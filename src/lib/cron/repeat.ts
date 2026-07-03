import { isAfter, isBefore } from 'date-fns';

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

function isSameUTCDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

function isSameUTCMonth(a: Date, b: Date): boolean {
  return a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();
}

function isSameUTCWeek(a: Date, b: Date, weekStartsOn: number): boolean {
  const msPerDay = 86_400_000;
  const aMid = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  const bMid = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  const aDow = new Date(aMid).getUTCDay();
  const bDow = new Date(bMid).getUTCDay();
  const aWeekStart = aMid - (((aDow - weekStartsOn + 7) % 7) * msPerDay);
  const bWeekStart = bMid - (((bDow - weekStartsOn + 7) % 7) * msPerDay);
  return aWeekStart === bWeekStart;
}

function isAfterTargetCalendarDate(now: Date, targetDate: Date): boolean {
  return isAfter(now, targetDate) && !isSameUTCDay(now, targetDate);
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
      return !isSameUTCDay(now, lastSent);
    case 'twice_daily': {
      if (!isSameUTCDay(now, lastSent)) return true;

      const currentIsAM = now.getUTCHours() < 12;
      const lastSentWasAM = lastSent.getUTCHours() < 12;
      return !currentIsAM && lastSentWasAM;
    }
    case 'weekly':
      return !isSameUTCWeek(now, lastSent, 1);
    case 'monthly':
      return !isSameUTCMonth(now, lastSent);
    default:
      return false;
  }
}
