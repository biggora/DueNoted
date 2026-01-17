import { EntityManager } from '@mikro-orm/core';
import { Reminder, NotifyVia } from '@/entities/Reminder';
import { Subscription } from '@/entities/Subscription';
import { Document } from '@/entities/Document';
import { Notification, NotificationType } from '@/entities/Notification';
import { User } from '@/entities/User';
import { differenceInDays, format } from 'date-fns';
import { sendEmail, isEmailConfigured } from '@/lib/email';
import { getReminderEmailTemplate } from '@/app/email-templates/reminder';

/**
 * Check if a reminder should be sent
 * @param reminder - The reminder to check
 * @param targetDate - The target date (expiry date or next billing date)
 * @returns true if reminder should be sent, false otherwise
 */
export function shouldSendReminder(reminder: Reminder, targetDate: Date): boolean {
  if (!reminder.isEnabled) {
    return false;
  }

  const daysUntil = differenceInDays(targetDate, new Date());

  // Check if the reminder was already sent today
  if (reminder.lastSentAt) {
    const daysSinceLastSent = differenceInDays(new Date(), reminder.lastSentAt);
    if (daysSinceLastSent < 1) {
      return false;
    }
  }

  // Check if daysBefore matches (for entity-based reminders)
  if (reminder.daysBefore !== undefined && reminder.daysBefore !== null) {
    return daysUntil === reminder.daysBefore;
  }

  // For manual reminders, check if due today
  if (daysUntil === 0 && !reminder.lastSentAt) {
    return true;
  }

  return false;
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
 * Create an in-app notification for a reminder
 * @param em - EntityManager
 * @param reminder - The reminder that triggered the notification
 * @param targetDate - The target date
 * @param entityType - Type of entity
 * @param entityId - ID of the entity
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
  if (!isEmailConfigured()) {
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
 * Send webhook reminder
 */
async function sendWebhookReminder(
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
          } else if (reminder.notifyVia === NotifyVia.WEBHOOK && reminder.webhookUrl) {
            const daysUntil = differenceInDays(reminder.dueDate, new Date());
            const webhookSent = await sendWebhookReminder(reminder.webhookUrl, {
              title: 'Reminder Due Today',
              message: `${reminder.title} is due today`,
              targetDate: reminder.dueDate,
              daysUntil,
              entityType: 'manual',
              entityName: reminder.title,
            });
            if (webhookSent) webhooksSent++;
          }

          reminder.lastSentAt = new Date();
          await em.persistAndFlush(reminder);
          sent++;
        }
        continue;
      }

      if (shouldSendReminder(reminder, targetDate)) {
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
        } else if (reminder.notifyVia === NotifyVia.WEBHOOK && reminder.webhookUrl) {
          const entityName = await getEntityName(em, reminder.entityType, reminder.entityId);
          const daysUntil = differenceInDays(targetDate, new Date());
          const message =
            daysUntil <= 0
              ? `${entityName || reminder.title} is due!`
              : `${entityName || reminder.title} is due in ${daysUntil} days`;

          const webhookSent = await sendWebhookReminder(reminder.webhookUrl, {
            title: 'Upcoming Reminder',
            message,
            targetDate,
            daysUntil,
            entityType: reminder.entityType,
            entityName: entityName || undefined,
          });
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
