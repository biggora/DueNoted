import { EntityManager } from '@mikro-orm/core';
import { ReminderEntity, NotifyVia } from '@/entities/Reminder.entity';
import { NotificationEntity, NotificationType } from '@/entities/Notification.entity';
import { CronStreamStats } from './types';
import { differenceInDays, isSameDay, isSameWeek, isSameMonth, getHours, format } from 'date-fns';
import { sendEmail, isEmailConfiguredAsync } from '@/lib/email';
import { getReminderEmailTemplate } from '@/app/email-templates/reminder';
import { ReminderRepeats } from '@/config';
import { createReminderWebhookPayload, resolveWebhookConfig, sendWebhook } from '@/lib/webhook';
import { sendAppriseNotification } from '@/lib/apprise';
import { logger } from '@/lib/logger';

/**
 * Check if a reminder should be sent based on repeat settings
 */
export function shouldSendReminder(
  reminder: ReminderEntity,
  targetDate: Date,
  now: Date = new Date()
): boolean {
  if (!reminder.isActive) return false;

  const daysUntil = differenceInDays(targetDate, now);

  // Lead time check
  const leadTimeDays = reminder.reminderLeadTime;

  // Don't send if past due (allow 0 for due today)
  if (daysUntil < 0) return false;

  if (leadTimeDays !== undefined && leadTimeDays !== null) {
    if (daysUntil > leadTimeDays) return false; // Too early
  }

  const reminderRepeat = reminder.reminderRepeat || ReminderRepeats.NONE;
  const lastSent = reminder.lastReminderSentAt;

  if (lastSent) {
    switch (reminderRepeat) {
      case ReminderRepeats.NONE:
        return false; // Already sent once

      case ReminderRepeats.DAILY:
      case ReminderRepeats.ONCE_DAILY:
        // Send if it's a new calendar day
        return !isSameDay(now, lastSent);

      case ReminderRepeats.TWICE_DAILY:
        // Window 1: AM (00:00 - 11:59)
        // Window 2: PM (12:00 - 23:59)
        const currentHour = getHours(now);
        const lastSentHour = getHours(lastSent);

        const isCurrentAM = currentHour < 12;
        const isLastSentAM = lastSentHour < 12;

        // If days are different, we can definitely send (it's a new day)
        if (!isSameDay(now, lastSent)) return true;

        // If same day:
        // If current is PM and last sent was AM, we can send.
        // If current is PM and last sent was PM, don't send.
        // If current is AM and last sent was AM, don't send.
        if (!isCurrentAM && isLastSentAM) return true;

        return false;

      case ReminderRepeats.WEEKLY:
        // Use !isSameWeek to ensure it sends once per calendar week?
        // Or strictly 7 days? "Weekly" usually implies "Same day next week".
        // To avoid drift, we can allow sending if it's a different calendar week AND at least 6 days have passed?
        // Let's stick to simple "New Calendar Week" for now as requested,
        // OR better: if difference is >= 7 days but using calendar days to be safe?
        // Let's use simple !isSameWeek from date-fns which respects locale (Sunday/Monday start).
        // Warning: !isSameWeek(Sat, Sun) is true. That might be too fast.
        // Let's use internal logic: Is it the same ISO week?
        return !isSameWeek(now, lastSent, { weekStartsOn: 1 }); // Monday start standard

      case ReminderRepeats.MONTHLY:
        return !isSameMonth(now, lastSent);

      default:
        return false;
    }
  }

  // First time send
  if (reminderRepeat === ReminderRepeats.NONE) {
    if (leadTimeDays !== undefined && leadTimeDays !== null) {
      return daysUntil <= leadTimeDays;
    }
    return daysUntil === 0;
  }

  // For repeating, if within window and lastSent checks out, send.
  return true;
}

export async function processReminders(em: EntityManager): Promise<CronStreamStats> {
  const stats: CronStreamStats = { checked: 0, sent: 0, errors: 0, details: [] };

  try {
    const reminders = await em.find(
      ReminderEntity,
      {
        isActive: true,
        isCompleted: false,
        $or: [{ entityType: 'manual' }, { entityType: null }],
      },
      { populate: ['user'] }
    );

    for (const reminder of reminders) {
      stats.checked++;
      try {
        const targetDate = reminder.dueDate;

        if (!shouldSendReminder(reminder, targetDate, new Date())) {
          continue;
        }

        const daysUntil = differenceInDays(targetDate, new Date());

        // 1. In-App Notification
        let title: string;
        let type: NotificationType;

        if (daysUntil < 0) {
          title = 'Overdue Reminder';
          type = NotificationType.DANGER;
        } else if (daysUntil === 0) {
          title = 'Due Today';
          type = NotificationType.DANGER;
        } else {
          title = 'Upcoming Reminder';
          type = daysUntil <= 3 ? NotificationType.WARNING : NotificationType.INFO;
        }
        const message = `${reminder.title} is due in ${daysUntil} day(s)`;

        const notification = em.create(NotificationEntity, {
          user: reminder.user,
          reminder,
          title,
          message,
          type,
          isRead: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // 2. Email
        if (reminder.notifyVia === NotifyVia.EMAIL) {
          const emailConfigured = await isEmailConfiguredAsync();
          if (emailConfigured) {
            const emailTemplate = getReminderEmailTemplate({
              userName: reminder.user.name,
              itemName: reminder.title,
              itemType: 'document', // Generic handling? There is no 'manual' type in template helper yet
              daysUntil,
              targetDate: format(targetDate, 'dd.MM.yyyy'),
            });

            // HACK: template defaults to Document/Subscription labels.
            // Ideally we update template, but for now reuse.

            await sendEmail({
              to: reminder.user.email,
              subject: emailTemplate.subject,
              html: emailTemplate.html,
              text: emailTemplate.text,
            });
          }
        }

        // 3. Webhook
        if (reminder.notifyVia === NotifyVia.WEBHOOK) {
          const webhookData = {
            title: 'Upcoming Reminder',
            message,
            targetDate,
            daysUntil,
            entityType: 'manual',
            entityName: reminder.title,
          };

          if (reminder.webhookUrl) {
            const payload = {
              ...webhookData,
              content: `**${title}**\n${message}\nDate: ${format(targetDate, 'dd.MM.yyyy')}`,
            };
            await fetch(reminder.webhookUrl, {
              method: 'POST',
              body: JSON.stringify(payload),
            }).catch((err) => logger.error({ err }, 'Failed to send webhook'));
          } else {
            const webhookConfig = await resolveWebhookConfig(
              'reminder',
              reminder.user.notificationWebhook
            );

            if (webhookConfig) {
              const payload = createReminderWebhookPayload(webhookData);
              await sendWebhook(payload, webhookConfig);
            }
          }
        }

        // 4. Apprise
        await sendAppriseNotification(
          title,
          message,
          type === NotificationType.DANGER
            ? 'failure'
            : type === NotificationType.WARNING
              ? 'warning'
              : 'info'
        );

        // Update State
        reminder.lastReminderSentAt = new Date();
        em.persist(notification);
        await em.flush();
        stats.sent++;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        stats.errors++;
        stats.details?.push(`Reminder ${reminder.id}: ${errorMessage}`);
      }
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    stats.errors++;
    stats.details?.push(`Fatal: ${errorMessage}`);
  }

  return stats;
}
