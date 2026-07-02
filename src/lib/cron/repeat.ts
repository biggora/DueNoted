import {
  getHours,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  isSameWeek,
} from 'date-fns';

export type RepeatStrategy = 'none' | 'daily' | 'once_daily' | 'twice_daily' | 'weekly' | 'monthly';

const DOCUMENT_REPEAT_VALUES = new Set<RepeatStrategy>(['none', 'daily', 'weekly', 'monthly']);
const SUBSCRIPTION_REPEAT_VALUES = new Set<RepeatStrategy>(['none', 'once_daily', 'twice_daily']);

interface RepeatNotificationOptions {
  now: Date;
  targetDate: Date;
  windowStart: Date;
  lastSent?: Date | null;
  repeat: RepeatStrategy;
}

function normalizeRepeat(value: unknown, allowed: Set<RepeatStrategy>): RepeatStrategy {
  if (typeof value !== 'string') return 'none';
  return allowed.has(value as RepeatStrategy) ? (value as RepeatStrategy) : 'none';
}

export function normalizeDocumentRepeat(value: unknown): RepeatStrategy {
  return normalizeRepeat(value, DOCUMENT_REPEAT_VALUES);
}

export function normalizeSubscriptionRepeat(value: unknown): RepeatStrategy {
  return normalizeRepeat(value, SUBSCRIPTION_REPEAT_VALUES);
}

function wasSentInWindow(lastSent: Date | null | undefined, windowStart: Date): boolean {
  return Boolean(lastSent && !isBefore(lastSent, windowStart));
}

function isAfterTargetCalendarDate(now: Date, targetDate: Date): boolean {
  return isAfter(now, targetDate) && !isSameDay(now, targetDate);
}

export function shouldSendRepeatNotification({
  now,
  targetDate,
  windowStart,
  lastSent,
  repeat,
}: RepeatNotificationOptions): boolean {
  if (isBefore(now, windowStart)) return false;

  if (isAfterTargetCalendarDate(now, targetDate)) {
    return !wasSentInWindow(lastSent, windowStart);
  }

  if (!wasSentInWindow(lastSent, windowStart)) return true;
  if (!lastSent) return true;

  switch (repeat) {
    case 'none':
      return false;
    case 'daily':
    case 'once_daily':
      return !isSameDay(now, lastSent);
    case 'twice_daily': {
      if (!isSameDay(now, lastSent)) return true;

      const currentIsAM = getHours(now) < 12;
      const lastSentWasAM = getHours(lastSent) < 12;
      return !currentIsAM && lastSentWasAM;
    }
    case 'weekly':
      return !isSameWeek(now, lastSent, { weekStartsOn: 1 });
    case 'monthly':
      return !isSameMonth(now, lastSent);
    default:
      return false;
  }
}
