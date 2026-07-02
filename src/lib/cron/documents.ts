import { EntityManager } from '@mikro-orm/core';
import { DocumentEntity } from '@/entities/Document.entity';
import { NotificationEntity, NotificationType } from '@/entities/Notification.entity';
import { CronStreamStats } from './types';
import { subDays, isAfter, differenceInDays, format } from 'date-fns';
import { sendEmail, isEmailConfiguredAsync } from '@/lib/email';
import { getReminderEmailTemplate } from '@/app/email-templates/reminder';
import { getDocumentLeadTimeDays, DocumentReminderLeadTime } from '@/config/reminder';
import { sendAppriseNotification } from '@/lib/apprise';
import { t } from '@/lib/i18n';
import { createDocumentWebhookPayload, resolveWebhookConfig, sendWebhook } from '@/lib/webhook';
import { normalizeDocumentRepeat, shouldSendRepeatNotification } from './repeat';

const DEFAULT_LEAD_TIME_DAYS = 7;

export async function processDocuments(em: EntityManager): Promise<CronStreamStats> {
  const stats: CronStreamStats = { checked: 0, sent: 0, errors: 0, details: [] };

  try {
    const documents = await em.find(DocumentEntity, { isActive: true }, { populate: ['user'] });

    const now = new Date();

    for (const doc of documents) {
      stats.checked++;
      try {
        // Resolve Lead Time
        let leadTimeDays = DEFAULT_LEAD_TIME_DAYS;
        if (doc.reminderLeadTime) {
          leadTimeDays = getDocumentLeadTimeDays(doc.reminderLeadTime);
        } else if (doc.user.defaultDocumentReminder?.leadTime) {
          // Assuming user default is stored as compatible string
          leadTimeDays = getDocumentLeadTimeDays(
            doc.user.defaultDocumentReminder.leadTime as DocumentReminderLeadTime
          );
        }

        const targetDate = doc.expiryDate;
        const windowStart = subDays(targetDate, leadTimeDays);

        // Self-Healing Gate
        // Condition 1: Time - Are we in the danger zone?
        const inDangerZone = isAfter(now, windowStart) || now.getTime() >= windowStart.getTime();

        if (!inDangerZone) {
          continue;
        }

        const repeat = normalizeDocumentRepeat(
          doc.reminderRepeat ?? doc.user.defaultDocumentReminder?.repeat
        );

        if (
          !shouldSendRepeatNotification({
            now,
            targetDate,
            windowStart,
            lastSent: doc.lastReminderSentAt,
            repeat,
          })
        ) {
          continue;
        }

        // Send In-App Notification
        const daysUntil = differenceInDays(targetDate, now);

        let type: NotificationType = NotificationType.INFO;
        if (daysUntil <= 14) type = NotificationType.WARNING; // Documents might need more time
        if (daysUntil <= 3) type = NotificationType.DANGER;

        const formattedDate = format(targetDate, 'dd.MM.yyyy');

        const notification = em.create(NotificationEntity, {
          user: doc.user,
          title: t('notifications.cron.documentExpiringTitle', doc.user.locale as 'en' | 'ru', {
            name: doc.name,
          }),
          message: t('notifications.cron.documentExpiringMessage', doc.user.locale as 'en' | 'ru', {
            name: doc.name,
            date: formattedDate,
            days: daysUntil,
          }),
          type,
          isRead: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Send Email
        const emailConfigured = await isEmailConfiguredAsync();
        if (emailConfigured) {
          const emailTemplate = getReminderEmailTemplate({
            userName: doc.user.name,
            itemName: doc.name,
            itemType: 'document',
            daysUntil,
            targetDate: format(targetDate, 'dd.MM.yyyy'),
          });

          await sendEmail({
            to: doc.user.email,
            subject: emailTemplate.subject,
            html: emailTemplate.html,
            text: emailTemplate.text,
          });
        }

        const webhookConfig = await resolveWebhookConfig('document', doc.user.notificationWebhook);
        if (webhookConfig) {
          const payload = createDocumentWebhookPayload({
            action: 'expiring',
            documentId: doc.id,
            name: doc.name,
            type: doc.type,
            expiryDate: targetDate,
            daysUntil,
          });

          await sendWebhook(payload, webhookConfig);
        }

        // Send Apprise
        const appriseTitle = t(
          'notifications.cron.documentExpiringTitle',
          doc.user.locale as 'en' | 'ru',
          {
            name: doc.name,
          }
        );
        const appriseMessage = t(
          'notifications.cron.documentExpiringMessage',
          doc.user.locale as 'en' | 'ru',
          {
            name: doc.name,
            date: formattedDate,
            days: daysUntil,
          }
        );
        await sendAppriseNotification(
          appriseTitle,
          appriseMessage,
          type === NotificationType.DANGER
            ? 'failure'
            : type === NotificationType.WARNING
              ? 'warning'
              : 'info'
        );

        // Update State
        doc.lastReminderSentAt = now;

        em.persist(notification);
        await em.flush();
        stats.sent++;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        stats.errors++;
        stats.details?.push(`Doc ${doc.id}: ${errorMessage}`);
      }
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    stats.errors++;
    stats.details?.push(`Fatal: ${errorMessage}`);
  }

  return stats;
}
