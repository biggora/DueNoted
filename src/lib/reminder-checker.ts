import { EntityManager } from '@mikro-orm/core';
import { Reminder, NotifyVia } from '@/entities/Reminder';
import { Subscription } from '@/entities/Subscription';
import { Document } from '@/entities/Document';
import { Notification, NotificationType } from '@/entities/Notification';
import { User } from '@/entities/User';
import { differenceInDays, differenceInWeeks, differenceInMonths, format } from 'date-fns';
import { sendEmail, isEmailConfiguredAsync } from '@/lib/email';
import { getReminderEmailTemplate } from '@/app/email-templates/reminder';
import {
  DocumentReminderRepeats,
  SubscriptionReminderRepeats,
  getDocumentLeadTimeDays,
} from '@/config';
import { sendWebhook, createReminderWebhookPayload, isEventEnabled } from '@/lib/webhook';

/**
 * Check if a reminder should be sent based on repeat settings
 * @param reminder - The reminder to check
 * @param targetDate - The target date (expiry date or next billing date)
 * @param repeatSetting - The repeat setting from the document/subscription
 * @param leadTimeDays - The lead time in days (when to start sending reminders)
 * @returns true if a reminder should be sent, false otherwise
 */
export function shouldSendReminder(
  reminder: Reminder,
  targetDate: Date,
  repeatSetting?: string | null,
  leadTimeDays?: number | null
): boolean {
  if (!reminder.isEnabled) {
    return false;
  }

  const now = new Date();
  const daysUntil = differenceInDays(targetDate, now);

  // Use leadTimeDays if provided, otherwise fall back to reminder.reminderLeadTime
  const effectiveLeadTimeDays = leadTimeDays ?? reminder.reminderLeadTime;

  // Don't send reminders for past events (unless within grace period of 0 days)
  if (daysUntil < 0) {
    return false;
  }

  // Check if we're within the reminder window (from leadTimeDays until target date)
  if (effectiveLeadTimeDays !== undefined && effectiveLeadTimeDays !== null) {
    if (daysUntil > effectiveLeadTimeDays) {
      return false; // Not yet time to start reminding
    }
  }

  // Handle repeat settings
  const reminderRepeat = repeatSetting || 'none';

  // Check last sent time based on repeat frequency
  if (reminder.lastSentAt) {
    const lastSent = reminder.lastSentAt;

    switch (reminderRepeat) {
      case DocumentReminderRepeats.NONE:
      case SubscriptionReminderRepeats.NONE:
        // Already sent, don't send again
        return false;

      case DocumentReminderRepeats.DAILY:
      case SubscriptionReminderRepeats.ONCE_DAILY: {
        // Send once per day
        const daysSinceLastSent = differenceInDays(now, lastSent);
        if (daysSinceLastSent < 1) {
          return false;
        }
        break;
      }

      case SubscriptionReminderRepeats.TWICE_DAILY: {
        // Send twice per day (every 12 hours)
        const hoursSinceLastSent = (now.getTime() - lastSent.getTime()) / (1000 * 60 * 60);
        if (hoursSinceLastSent < 12) {
          return false;
        }
        break;
      }

      case DocumentReminderRepeats.WEEKLY: {
        // Send once per week
        const weeksSinceLastSent = differenceInWeeks(now, lastSent);
        if (weeksSinceLastSent < 1) {
          return false;
        }
        break;
      }

      case DocumentReminderRepeats.MONTHLY: {
        // Send once per month
        const monthsSinceLastSent = differenceInMonths(now, lastSent);
        if (monthsSinceLastSent < 1) {
          return false;
        }
        break;
      }

      default:
        // Unknown repeat setting, treat as no repeat
        return false;
    }
  }

  // For first-time sends with no repeat setting
  if (
    reminderRepeat === 'none' ||
    reminderRepeat === DocumentReminderRepeats.NONE ||
    reminderRepeat === SubscriptionReminderRepeats.NONE
  ) {
    // Only send if daysBefore matches exactly
    if (effectiveLeadTimeDays !== undefined && effectiveLeadTimeDays !== null) {
      return daysUntil === effectiveLeadTimeDays;
    }
    // For manual reminders, check if due today
    return daysUntil === 0;
  }

  // For repeating reminders, send if we're within the reminder window
  return true;
}

/**
 * Get the target date for a reminder based on entity type
 * @param em - EntityManager
 * @param entityType - Type of entity ('subscription' or 'document')
 * @param entityId - ID of the entity
 * @returns The target date or null if entity not found
 */
export async function getTargetDate(
  em: EntityManager,
  entityType: string | undefined,
  entityId: string | undefined
): Promise<Date | null> {
  if (!entityType || !entityId) {
    return null;
  }

  if (entityType === 'subscription') {
    const subscription = await em.findOne(Subscription, { id: entityId });
    return subscription?.nextBillingDate || null;
  }

  if (entityType === 'document') {
    const document = await em.findOne(Document, { id: entityId });
    return document?.expiryDate || null;
  }

  return null;
}

/**
 * Get reminder settings from the entity
 * @param em - EntityManager
 * @param entityType - Type of entity ('subscription' or 'document')
 * @param entityId - ID of the entity
 * @returns Object with repeat setting and lead time days
 */
export async function getReminderSettings(
  em: EntityManager,
  entityType: string | undefined,
  entityId: string | undefined
): Promise<{ repeatSetting: string | null; leadTimeDays: number | null }> {
  if (!entityType || !entityId) {
    return { repeatSetting: null, leadTimeDays: null };
  }

  if (entityType === 'subscription') {
    const subscription = await em.findOne(Subscription, { id: entityId });
    if (subscription) {
      return {
        repeatSetting: subscription.reminderRepeat || null,
        leadTimeDays: subscription.reminderLeadTime || null,
      };
    }
  }

  if (entityType === 'document') {
    const document = await em.findOne(Document, { id: entityId });
    if (document) {
      return {
        repeatSetting: document.reminderRepeat || null,
        leadTimeDays: document.reminderLeadTime
          ? getDocumentLeadTimeDays(document.reminderLeadTime)
          : null,
      };
    }
  }

  return { repeatSetting: null, leadTimeDays: null };
}

/**
 * Create an in-app notification for a reminder
 * @param em - EntityManager
 * @param reminder - The reminder that triggered the notification
 * @param targetDate - The target date
 */
export async function createReminderNotification(
  em: EntityManager,
  reminder: Reminder,
  targetDate: Date
): Promise<void> {
  const daysUntil = differenceInDays(targetDate, new Date());

  let title: string;
  let message: string;
  let type: NotificationType;

  if (daysUntil < 0) {
    title = 'Overdue Reminder';
    message = `${reminder.title} is overdue by ${Math.abs(daysUntil)} day(s)`;
    type = NotificationType.DANGER;
  } else if (daysUntil === 0) {
    title = 'Due Today';
    message = `${reminder.title} is due today`;
    type = NotificationType.DANGER;
  } else if (daysUntil <= 7) {
    title = 'Upcoming Reminder';
    message = `${reminder.title} is due in ${daysUntil} day(s)`;
    type = NotificationType.DANGER;
  } else if (daysUntil <= 30) {
    title = 'Upcoming Reminder';
    message = `${reminder.title} is due in ${daysUntil} day(s)`;
    type = NotificationType.WARNING;
  } else {
    title = 'Upcoming Reminder';
    message = `${reminder.title} is due in ${daysUntil} day(s)`;
    type = NotificationType.INFO;
  }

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

  await em.persistAndFlush(notification);
}

/**
 * Send email reminder
 * @param em - EntityManager
 * @param reminder - The reminder
 * @param targetDate - The target date
 * @param entityName - Name of the entity (subscription or document name)
 */
async function sendEmailReminder(
  em: EntityManager,
  reminder: Reminder,
  targetDate: Date,
  entityName: string
): Promise<boolean> {
  const emailConfigured = await isEmailConfiguredAsync();
  if (!emailConfigured) {
    console.warn('Email not configured. Skipping email reminder.');
    return false;
  }

  const userId =
    typeof reminder.user === 'string' ? reminder.user : (reminder.user as unknown as User).id;
  const user = await em.findOne(User, { id: userId });
  if (!user) {
    console.error('User not found for reminder:', reminder.id);
    return false;
  }

  const daysUntil = differenceInDays(targetDate, new Date());
  const entityType = reminder.entityType === 'subscription' ? 'subscription' : 'document';

  const emailTemplate = getReminderEmailTemplate({
    userName: user.name,
    itemName: entityName,
    itemType: entityType,
    daysUntil,
    targetDate: format(targetDate, 'dd.MM.yyyy'),
  });

  return sendEmail({
    to: user.email,
    subject: emailTemplate.subject,
    html: emailTemplate.html,
    text: emailTemplate.text,
  });
}

/**
 * Send webhook reminder using per-reminder URL
 */
async function sendWebhookReminderDirect(
  webhookUrl: string,
  data: {
    title: string;
    message: string;
    targetDate: Date;
    daysUntil: number;
    entityType?: string;
    entityName?: string;
  }
): Promise<boolean> {
  try {
    const formattedDate = format(data.targetDate, 'dd.MM.yyyy');

    // Format message for chat apps (Discord, Slack, etc.)
    const content = `**${data.title}**\n${data.message}\nDate: ${formattedDate}`;

    const payload = {
      content, // For Discord/Slack compatibility
      text: content, // For generic compatibility
      ...data,
      formattedDate,
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(`Webhook failed with status: ${response.status} ${response.statusText}`);
    }

    return response.ok;
  } catch (error) {
    console.error('Error sending webhook:', error);
    return false;
  }
}

/**
 * Send webhook reminder using global webhook service
 */
async function sendWebhookReminderGlobal(data: {
  title: string;
  message: string;
  targetDate: Date;
  daysUntil: number;
  entityType?: string;
  entityName?: string;
}): Promise<boolean> {
  // Check if reminder events are enabled for global webhook
  const isReminderEventEnabled = await isEventEnabled('reminder');
  if (!isReminderEventEnabled) {
    return false;
  }

  const payload = createReminderWebhookPayload(data);
  const result = await sendWebhook(payload);
  return result.success;
}

/**
 * Get entity name for reminder
 */
async function getEntityName(
  em: EntityManager,
  entityType: string | undefined,
  entityId: string | undefined
): Promise<string | null> {
  if (!entityType || !entityId) {
    return null;
  }

  if (entityType === 'subscription') {
    const subscription = await em.findOne(Subscription, { id: entityId });
    return subscription?.name || null;
  }

  if (entityType === 'document') {
    const document = await em.findOne(Document, { id: entityId });
    return document?.name || null;
  }

  return null;
}

/**
 * Check all reminders and send notifications
 * @param em - EntityManager
 * @returns Object with counts of reminders checked and notifications sent
 */
export async function checkAndSendReminders(em: EntityManager): Promise<{
  checked: number;
  sent: number;
  emailsSent: number;
  webhooksSent: number;
  errors: number;
}> {
  const reminders = await em.find(Reminder, {
    isCompleted: false,
    isEnabled: true,
  });

  let checked = 0;
  let sent = 0;
  let emailsSent = 0;
  let webhooksSent = 0;
  let errors = 0;

  for (const reminder of reminders) {
    checked++;

    try {
      const targetDate = await getTargetDate(em, reminder.entityType, reminder.entityId);

      if (!targetDate) {
        // For manual reminders without entity, use dueDate
        if (reminder.dueDate && shouldSendReminder(reminder, reminder.dueDate)) {
          // Always create in-app notification
          await createReminderNotification(em, reminder, reminder.dueDate);

          // Send email if notifyVia is email
          if (reminder.notifyVia === NotifyVia.EMAIL) {
            const emailSent = await sendEmailReminder(
              em,
              reminder,
              reminder.dueDate,
              reminder.title
            );
            if (emailSent) emailsSent++;
          } else if (reminder.notifyVia === NotifyVia.WEBHOOK) {
            const daysUntil = differenceInDays(reminder.dueDate, new Date());
            const webhookData = {
              title: 'Reminder Due Today',
              message: `${reminder.title} is due today`,
              targetDate: reminder.dueDate,
              daysUntil,
              entityType: 'manual',
              entityName: reminder.title,
            };

            // Try per-reminder webhook first, then fall back to global webhook
            let webhookSent = false;
            if (reminder.webhookUrl) {
              webhookSent = await sendWebhookReminderDirect(reminder.webhookUrl, webhookData);
            } else {
              webhookSent = await sendWebhookReminderGlobal(webhookData);
            }
            if (webhookSent) webhooksSent++;
          }

          reminder.lastSentAt = new Date();
          await em.persistAndFlush(reminder);
          sent++;
        }
        continue;
      }

      // Get reminder settings from the entity
      const { repeatSetting, leadTimeDays } = await getReminderSettings(
        em,
        reminder.entityType,
        reminder.entityId
      );

      if (shouldSendReminder(reminder, targetDate, repeatSetting, leadTimeDays)) {
        // Always create in-app notification
        await createReminderNotification(em, reminder, targetDate);

        // Send email if notifyVia is email
        if (reminder.notifyVia === NotifyVia.EMAIL) {
          const entityName = await getEntityName(em, reminder.entityType, reminder.entityId);
          const emailSent = await sendEmailReminder(
            em,
            reminder,
            targetDate,
            entityName || reminder.title
          );
          if (emailSent) emailsSent++;
        } else if (reminder.notifyVia === NotifyVia.WEBHOOK) {
          const entityName = await getEntityName(em, reminder.entityType, reminder.entityId);
          const daysUntil = differenceInDays(targetDate, new Date());
          const message =
            daysUntil <= 0
              ? `${entityName || reminder.title} is due!`
              : `${entityName || reminder.title} is due in ${daysUntil} days`;

          const webhookData = {
            title: 'Upcoming Reminder',
            message,
            targetDate,
            daysUntil,
            entityType: reminder.entityType,
            entityName: entityName || undefined,
          };

          // Try per-reminder webhook first, then fall back to global webhook
          let webhookSent = false;
          if (reminder.webhookUrl) {
            webhookSent = await sendWebhookReminderDirect(reminder.webhookUrl, webhookData);
          } else {
            webhookSent = await sendWebhookReminderGlobal(webhookData);
          }
          if (webhookSent) webhooksSent++;
        }

        reminder.lastSentAt = new Date();
        await em.persistAndFlush(reminder);
        sent++;
      }
    } catch (error) {
      console.error(`Error processing reminder ${reminder.id}:`, error);
      errors++;
    }
  }

  return { checked, sent, emailsSent, webhooksSent, errors };
}
