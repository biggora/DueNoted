import { EntityManager } from '@mikro-orm/core';
import { Reminder, NotifyVia } from '@/entities/Reminder';
import { Notification, NotificationType } from '@/entities/Notification';
import { CronStreamStats } from './types';
import { differenceInDays, differenceInWeeks, differenceInMonths, format } from 'date-fns';
import { sendEmail, isEmailConfiguredAsync } from '@/lib/email';
import { getReminderEmailTemplate } from '@/app/email-templates/reminder';
import { ReminderRepeats } from '@/config';
import { sendWebhook, createReminderWebhookPayload, isEventEnabled } from '@/lib/webhook';

/**
 * Check if a reminder should be sent based on repeat settings
 */
function shouldSendReminder(reminder: Reminder, targetDate: Date): boolean {
  if (!reminder.isActive) return false;

  const now = new Date();
  const daysUntil = differenceInDays(targetDate, now);

  // Lead time check
  const leadTimeDays = reminder.reminderLeadTime;

  // Don't send if past due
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
        // Send once per day
        return differenceInDays(now, lastSent) >= 1;
      case ReminderRepeats.TWICE_DAILY:
        const hoursSince = (now.getTime() - lastSent.getTime()) / (1000 * 60 * 60);
        return hoursSince >= 12;
      case ReminderRepeats.WEEKLY:
        return differenceInWeeks(now, lastSent) >= 1;
      case ReminderRepeats.MONTHLY:
        return differenceInMonths(now, lastSent) >= 1;
      default:
        return false;
    }
  }

  // First time send
  if (reminderRepeat === ReminderRepeats.NONE) {
    if (leadTimeDays !== undefined && leadTimeDays !== null) {
      // Strict match or window start?
      // Previous logic: return daysUntil === leadTimeDays;
      // But cron might run later. Better: return daysUntil <= leadTimeDays;
      // But if simple reminder, we want to send it ONCE when it enters window.
      // Since lastSent is null, we send it.
      // Then lastSent becomes set, and repeat=none prevents future sends.
      return daysUntil <= leadTimeDays;
    }
    // For manual w/o lead time, usually due today?
    return daysUntil === 0;
  }

  // For repeating, if within window and lastSent checks out, send.
  return true;
}

export async function processReminders(em: EntityManager): Promise<CronStreamStats> {
  const stats: CronStreamStats = { checked: 0, sent: 0, errors: 0, details: [] };

  try {
    const reminders = await em.find(
      Reminder,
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

        if (!shouldSendReminder(reminder, targetDate)) {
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

        const notification = em.create(Notification, {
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

          // Logic from reminder-checker.ts
          const isReminderEventEnabled = await isEventEnabled('reminder');
          if (isReminderEventEnabled) {
            // Only if enabled globally?
            // reminder-checker also checks per-reminder webhookUrl
            if (reminder.webhookUrl) {
              // Direct code copy from checker for direct webhook
              const payload = {
                ...webhookData,
                content: `**${title}**\n${message}\nDate: ${format(targetDate, 'dd.MM.yyyy')}`,
              };
              await fetch(reminder.webhookUrl, {
                method: 'POST',
                body: JSON.stringify(payload),
              }).catch(console.error);
            } else {
              const payload = createReminderWebhookPayload(webhookData);
              await sendWebhook(payload);
            }
          }
        }

        // Update State
        reminder.lastReminderSentAt = new Date();
        await em.persistAndFlush([notification, reminder]);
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
