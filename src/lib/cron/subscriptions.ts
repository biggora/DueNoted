import { EntityManager } from '@mikro-orm/core';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { NotificationEntity, NotificationType } from '@/entities/Notification.entity';
import { CronStreamStats } from './types';
import { subDays, isAfter, differenceInDays, format } from 'date-fns';
import { sendEmail, isEmailConfiguredAsync } from '@/lib/email';
import { getReminderEmailTemplate } from '@/app/email-templates/reminder';
import { sendAppriseNotification } from '@/lib/apprise';
import { createSubscriptionWebhookPayload, resolveWebhookTargets } from '@/lib/webhook';
import { sendToWebhookTargets } from './webhook-delivery';
import { normalizeSubscriptionRepeat, shouldSendRepeatNotification } from './repeat';

const DEFAULT_LEAD_TIME = 7;

export async function processSubscriptions(em: EntityManager): Promise<CronStreamStats> {
  const stats: CronStreamStats = { checked: 0, sent: 0, errors: 0, details: [] };

  try {
    const subscriptions = await em.find(
      SubscriptionEntity,
      {
        isActive: true,
        isArchived: false,
      },
      { populate: ['user', 'category'] }
    );

    const now = new Date();

    for (const sub of subscriptions) {
      stats.checked++;
      try {
        // Resolve Config
        // Access user settings safely
        const userSettings = sub.user.defaultSubscriptionReminder;
        const leadTime = sub.reminderLeadTime ?? userSettings?.leadTime ?? DEFAULT_LEAD_TIME;
        const targetDate = sub.nextBillingDate;

        // Define Window ("Danger Zone")
        const windowStart = subDays(targetDate, leadTime);

        // Self-Healing Gate
        // Condition 1: Time - Are we in the danger zone?
        const inDangerZone = isAfter(now, windowStart) || now.getTime() >= windowStart.getTime();

        if (!inDangerZone) {
          continue;
        }

        const repeat = normalizeSubscriptionRepeat(
          sub.reminderRepeat ?? sub.user.defaultSubscriptionReminder?.repeat
        );

        if (
          !shouldSendRepeatNotification({
            now,
            targetDate,
            windowStart,
            lastSent: sub.lastReminderSentAt,
            repeat,
          })
        ) {
          continue;
        }

        // Send In-App Notification
        const daysUntil = differenceInDays(targetDate, now);

        let type: NotificationType = NotificationType.INFO;
        if (daysUntil <= 3) type = NotificationType.WARNING;
        if (daysUntil <= 1) type = NotificationType.DANGER;

        const notification = em.create(NotificationEntity, {
          user: sub.user,
          title: `Продление подписки: ${sub.name}`,
          message: `Подписка ${sub.name} будет продлена ${format(targetDate, 'dd.MM.yyyy')} (${daysUntil} дн.)`,
          type,
          isRead: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Track attempted external channels and how many failed, so we can
        // skip "sent" bookkeeping only when every attempted channel failed.
        let attemptedChannels = 0;
        let failedChannels = 0;

        // Send Email
        const emailConfigured = await isEmailConfiguredAsync();
        if (emailConfigured) {
          const emailTemplate = getReminderEmailTemplate({
            userName: sub.user.name,
            itemName: sub.name,
            itemType: 'subscription',
            daysUntil,
            targetDate: format(targetDate, 'dd.MM.yyyy'),
          });

          attemptedChannels++;
          const emailSent = await sendEmail({
            to: sub.user.email,
            subject: emailTemplate.subject,
            html: emailTemplate.html,
            text: emailTemplate.text,
          });
          if (!emailSent) failedChannels++;
        }

        const webhookTargets = await resolveWebhookTargets('subscription', sub.user);
        if (webhookTargets.length > 0) {
          const payload = createSubscriptionWebhookPayload({
            action: 'payment_due',
            subscriptionId: sub.id,
            name: sub.name,
            amount: sub.amountUnknown ? undefined : sub.amount,
            currency: sub.currency,
            nextBillingDate: targetDate,
            daysUntil,
            categoryName: sub.category?.name,
            url: sub.url,
          });

          attemptedChannels++;
          const delivery = await sendToWebhookTargets(webhookTargets, payload, { subId: sub.id });
          if (delivery.failed === delivery.attempted) failedChannels++;
        }

        // Send Apprise
        await sendAppriseNotification(
          `Продление подписки: ${sub.name}`,
          `Подписка ${sub.name} будет продлена ${format(targetDate, 'dd.MM.yyyy')} (${daysUntil} дн.)`,
          type === NotificationType.DANGER
            ? 'failure'
            : type === NotificationType.WARNING
              ? 'warning'
              : 'info'
        );

        // If external channels were attempted and every one failed, record an
        // error and skip "sent" bookkeeping so it is retried on the next run.
        if (attemptedChannels > 0 && failedChannels === attemptedChannels) {
          stats.errors++;
          stats.details?.push(`Sub ${sub.id}: all notification channels failed`);
          continue;
        }

        // Update State
        sub.lastReminderSentAt = now;

        em.persist(notification);
        await em.flush();
        stats.sent++;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        stats.errors++;
        stats.details?.push(`Sub ${sub.id}: ${errorMessage}`);
      }
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    stats.errors++;
    stats.details?.push(`Fatal: ${errorMessage}`);
  }

  return stats;
}
