export const ReminderPriorities = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
} as const;

export type ReminderPriority = (typeof ReminderPriorities)[keyof typeof ReminderPriorities];

export const NotificationMethods = {
  APP: 'app',
  EMAIL: 'email',
  WEBHOOK: 'webhook',
} as const;

export type NotificationMethod = (typeof NotificationMethods)[keyof typeof NotificationMethods];

export const PRIORITY_OPTIONS = [
  { value: ReminderPriorities.LOW, labelKey: 'reminders.priorities.low' },
  { value: ReminderPriorities.MEDIUM, labelKey: 'reminders.priorities.medium' },
  { value: ReminderPriorities.HIGH, labelKey: 'reminders.priorities.high' },
];

export const NOTIFICATION_METHOD_OPTIONS = [
  { value: NotificationMethods.APP, labelKey: 'reminders.app' },
  { value: NotificationMethods.EMAIL, labelKey: 'reminders.email' },
  { value: NotificationMethods.WEBHOOK, labelKey: 'reminders.webhook' },
];
