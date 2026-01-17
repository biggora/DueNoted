export const BillingCycles = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  QUARTERLY: 'quarterly',
  YEARLY: 'yearly',
} as const;

export type BillingCycle = (typeof BillingCycles)[keyof typeof BillingCycles];

export const BILLING_CYCLE_OPTIONS = [
  { value: BillingCycles.DAILY, labelKey: 'subscriptions.daily' },
  { value: BillingCycles.WEEKLY, labelKey: 'subscriptions.weekly' },
  { value: BillingCycles.MONTHLY, labelKey: 'subscriptions.monthly' },
  { value: BillingCycles.QUARTERLY, labelKey: 'subscriptions.quarterly' },
  { value: BillingCycles.YEARLY, labelKey: 'subscriptions.yearly' },
];
