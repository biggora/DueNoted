import { addDays, addWeeks, addMonths, addYears, startOfDay, isBefore } from 'date-fns';

export type BillingCycle = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly';

/**
 * Compute a billing date `count` cycles after the anchor date.
 * Always derives from the original anchor to avoid month-end drift.
 * Throws on an unknown cycle so callers cannot spin in an infinite loop.
 */
function advanceFromAnchor(anchor: Date, cycle: BillingCycle, count: number): Date {
  switch (cycle) {
    case 'daily':
      return addDays(anchor, count);
    case 'weekly':
      return addWeeks(anchor, count);
    case 'monthly':
      return addMonths(anchor, count);
    case 'quarterly':
      return addMonths(anchor, count * 3);
    case 'semiannual':
      return addMonths(anchor, count * 6);
    case 'yearly':
      return addYears(anchor, count);
    default:
      throw new Error(`Invalid billing cycle: ${String(cycle)}`);
  }
}

/**
 * Calculates the next billing date based on start date and cycle.
 * If the calculated date is in the past, it continues to increment until it reaches a future date.
 */
export function calculateNextBillingDate(
  startDate: Date,
  cycle: BillingCycle,
  fromDate: Date = new Date()
): Date {
  const anchor = startOfDay(startDate);
  const comparisonDate = startOfDay(fromDate);

  // If start date is today or in the future, it's the first billing date
  if (!isBefore(anchor, comparisonDate)) {
    return anchor;
  }

  // Increment until we find the first occurrence on or after comparisonDate.
  // Each candidate is computed from the ORIGINAL anchor using a cycle counter,
  // preventing month-end drift (e.g. Jan 31 -> Feb 28 -> Mar 28).
  let count = 1;
  let nextDate = advanceFromAnchor(anchor, cycle, count);
  while (isBefore(nextDate, comparisonDate)) {
    count++;
    nextDate = advanceFromAnchor(anchor, cycle, count);
  }

  return nextDate;
}

/**
 * Formats a decimal amount for storage (ensuring it's a number)
 */
export function formatAmount(amount: string | number): number {
  return typeof amount === 'string' ? parseFloat(amount) : amount;
}
