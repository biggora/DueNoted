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

// Document reminder lead time options (1-3 weeks, 1-6 months)
export const DocumentReminderLeadTimes = {
  ONE_WEEK: '1w',
  TWO_WEEKS: '2w',
  THREE_WEEKS: '3w',
  ONE_MONTH: '1m',
  TWO_MONTHS: '2m',
  THREE_MONTHS: '3m',
  FOUR_MONTHS: '4m',
  FIVE_MONTHS: '5m',
  SIX_MONTHS: '6m',
} as const;

export type DocumentReminderLeadTime =
  (typeof DocumentReminderLeadTimes)[keyof typeof DocumentReminderLeadTimes];

export const DOCUMENT_REMINDER_LEAD_TIME_OPTIONS = [
  { value: DocumentReminderLeadTimes.ONE_WEEK, labelKey: 'reminders.leadTime.1w', days: 7 },
  { value: DocumentReminderLeadTimes.TWO_WEEKS, labelKey: 'reminders.leadTime.2w', days: 14 },
  { value: DocumentReminderLeadTimes.THREE_WEEKS, labelKey: 'reminders.leadTime.3w', days: 21 },
  { value: DocumentReminderLeadTimes.ONE_MONTH, labelKey: 'reminders.leadTime.1m', days: 30 },
  { value: DocumentReminderLeadTimes.TWO_MONTHS, labelKey: 'reminders.leadTime.2m', days: 60 },
  { value: DocumentReminderLeadTimes.THREE_MONTHS, labelKey: 'reminders.leadTime.3m', days: 90 },
  { value: DocumentReminderLeadTimes.FOUR_MONTHS, labelKey: 'reminders.leadTime.4m', days: 120 },
  { value: DocumentReminderLeadTimes.FIVE_MONTHS, labelKey: 'reminders.leadTime.5m', days: 150 },
  { value: DocumentReminderLeadTimes.SIX_MONTHS, labelKey: 'reminders.leadTime.6m', days: 180 },
];

// Document reminder repeat options
export const DocumentReminderRepeats = {
  NONE: 'none',
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
} as const;

export type DocumentReminderRepeat =
  (typeof DocumentReminderRepeats)[keyof typeof DocumentReminderRepeats];

export const DOCUMENT_REMINDER_REPEAT_OPTIONS = [
  { value: DocumentReminderRepeats.NONE, labelKey: 'reminders.repeat.none' },
  { value: DocumentReminderRepeats.DAILY, labelKey: 'reminders.repeat.daily' },
  { value: DocumentReminderRepeats.WEEKLY, labelKey: 'reminders.repeat.weekly' },
  { value: DocumentReminderRepeats.MONTHLY, labelKey: 'reminders.repeat.monthly' },
];

// Subscription reminder repeat options
export const SubscriptionReminderRepeats = {
  NONE: 'none',
  ONCE_DAILY: 'once_daily',
  TWICE_DAILY: 'twice_daily',
} as const;

export type SubscriptionReminderRepeat =
  (typeof SubscriptionReminderRepeats)[keyof typeof SubscriptionReminderRepeats];

export const SUBSCRIPTION_REMINDER_REPEAT_OPTIONS = [
  { value: SubscriptionReminderRepeats.NONE, labelKey: 'reminders.repeat.none' },
  { value: SubscriptionReminderRepeats.ONCE_DAILY, labelKey: 'reminders.repeat.onceDaily' },
  { value: SubscriptionReminderRepeats.TWICE_DAILY, labelKey: 'reminders.repeat.twiceDaily' },
];

// Subscription reminder days before options (1-10 days)
export const SUBSCRIPTION_REMINDER_DAYS_OPTIONS = [
  { value: 1, labelKey: 'reminders.daysBefore.1' },
  { value: 2, labelKey: 'reminders.daysBefore.2' },
  { value: 3, labelKey: 'reminders.daysBefore.3' },
  { value: 4, labelKey: 'reminders.daysBefore.4' },
  { value: 5, labelKey: 'reminders.daysBefore.5' },
  { value: 6, labelKey: 'reminders.daysBefore.6' },
  { value: 7, labelKey: 'reminders.daysBefore.7' },
  { value: 8, labelKey: 'reminders.daysBefore.8' },
  { value: 9, labelKey: 'reminders.daysBefore.9' },
  { value: 10, labelKey: 'reminders.daysBefore.10' },
];

// Helper function to get days from document lead time
export function getDocumentLeadTimeDays(leadTime: DocumentReminderLeadTime): number {
  const option = DOCUMENT_REMINDER_LEAD_TIME_OPTIONS.find((o) => o.value === leadTime);
  return option?.days || 0;
}

// Combined reminder lead time options (1-10 days + 1-3 weeks + 1-6 months)
export const ReminderLeadTimes = {
  ONE_DAY: '1d',
  TWO_DAYS: '2d',
  THREE_DAYS: '3d',
  FOUR_DAYS: '4d',
  FIVE_DAYS: '5d',
  SIX_DAYS: '6d',
  SEVEN_DAYS: '7d',
  EIGHT_DAYS: '8d',
  NINE_DAYS: '9d',
  TEN_DAYS: '10d',
  ONE_WEEK: '1w',
  TWO_WEEKS: '2w',
  THREE_WEEKS: '3w',
  ONE_MONTH: '1m',
  TWO_MONTHS: '2m',
  THREE_MONTHS: '3m',
  FOUR_MONTHS: '4m',
  FIVE_MONTHS: '5m',
  SIX_MONTHS: '6m',
} as const;

export type ReminderLeadTime = (typeof ReminderLeadTimes)[keyof typeof ReminderLeadTimes];

export const REMINDER_LEAD_TIME_OPTIONS = [
  { value: ReminderLeadTimes.ONE_DAY, labelKey: 'reminders.leadTime.1d', days: 1 },
  { value: ReminderLeadTimes.TWO_DAYS, labelKey: 'reminders.leadTime.2d', days: 2 },
  { value: ReminderLeadTimes.THREE_DAYS, labelKey: 'reminders.leadTime.3d', days: 3 },
  { value: ReminderLeadTimes.FOUR_DAYS, labelKey: 'reminders.leadTime.4d', days: 4 },
  { value: ReminderLeadTimes.FIVE_DAYS, labelKey: 'reminders.leadTime.5d', days: 5 },
  { value: ReminderLeadTimes.SIX_DAYS, labelKey: 'reminders.leadTime.6d', days: 6 },
  { value: ReminderLeadTimes.SEVEN_DAYS, labelKey: 'reminders.leadTime.7d', days: 7 },
  { value: ReminderLeadTimes.EIGHT_DAYS, labelKey: 'reminders.leadTime.8d', days: 8 },
  { value: ReminderLeadTimes.NINE_DAYS, labelKey: 'reminders.leadTime.9d', days: 9 },
  { value: ReminderLeadTimes.TEN_DAYS, labelKey: 'reminders.leadTime.10d', days: 10 },
  { value: ReminderLeadTimes.ONE_WEEK, labelKey: 'reminders.leadTime.1w', days: 7 },
  { value: ReminderLeadTimes.TWO_WEEKS, labelKey: 'reminders.leadTime.2w', days: 14 },
  { value: ReminderLeadTimes.THREE_WEEKS, labelKey: 'reminders.leadTime.3w', days: 21 },
  { value: ReminderLeadTimes.ONE_MONTH, labelKey: 'reminders.leadTime.1m', days: 30 },
  { value: ReminderLeadTimes.TWO_MONTHS, labelKey: 'reminders.leadTime.2m', days: 60 },
  { value: ReminderLeadTimes.THREE_MONTHS, labelKey: 'reminders.leadTime.3m', days: 90 },
  { value: ReminderLeadTimes.FOUR_MONTHS, labelKey: 'reminders.leadTime.4m', days: 120 },
  { value: ReminderLeadTimes.FIVE_MONTHS, labelKey: 'reminders.leadTime.5m', days: 150 },
  { value: ReminderLeadTimes.SIX_MONTHS, labelKey: 'reminders.leadTime.6m', days: 180 },
];

// Combined reminder repeat options (no repeat + daily frequencies + weekly/monthly)
export const ReminderRepeats = {
  NONE: 'none',
  ONCE_DAILY: 'once_daily',
  TWICE_DAILY: 'twice_daily',
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
} as const;

export type ReminderRepeat = (typeof ReminderRepeats)[keyof typeof ReminderRepeats];

export const REMINDER_REPEAT_OPTIONS = [
  { value: ReminderRepeats.NONE, labelKey: 'reminders.repeat.none' },
  { value: ReminderRepeats.ONCE_DAILY, labelKey: 'reminders.repeat.onceDaily' },
  { value: ReminderRepeats.TWICE_DAILY, labelKey: 'reminders.repeat.twiceDaily' },
  { value: ReminderRepeats.DAILY, labelKey: 'reminders.repeat.daily' },
  { value: ReminderRepeats.WEEKLY, labelKey: 'reminders.repeat.weekly' },
  { value: ReminderRepeats.MONTHLY, labelKey: 'reminders.repeat.monthly' },
];

// Helper function to get days from reminder lead time
export function getReminderLeadTimeDays(leadTime: ReminderLeadTime): number {
  const option = REMINDER_LEAD_TIME_OPTIONS.find((o) => o.value === leadTime);
  return option?.days || 0;
}
