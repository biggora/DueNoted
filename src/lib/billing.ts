import { addDays, addWeeks, addMonths, addYears, startOfDay, isBefore } from 'date-fns';

export type BillingCycle = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly';

/**
 * Calculates the next billing date based on start date and cycle.
 * If the calculated date is in the past, it continues to increment until it reaches a future date.
 */
export function calculateNextBillingDate(
  startDate: Date,
  cycle: BillingCycle,
  fromDate: Date = new Date()
): Date {
  let nextDate = startOfDay(startDate);
  const comparisonDate = startOfDay(fromDate);

  // If start date is today or in the future, it's the first billing date
  if (!isBefore(nextDate, comparisonDate)) {
    return nextDate;
  }

  // Increment until we find the first occurrence on or after comparisonDate
  while (isBefore(nextDate, comparisonDate)) {
    switch (cycle) {
      case 'daily':
        nextDate = addDays(nextDate, 1);
        break;
      case 'weekly':
        nextDate = addWeeks(nextDate, 1);
        break;
      case 'monthly':
        nextDate = addMonths(nextDate, 1);
        break;
      case 'quarterly':
        nextDate = addMonths(nextDate, 3);
        break;
      case 'semiannual':
        nextDate = addMonths(nextDate, 6);
        break;
      case 'yearly':
        nextDate = addYears(nextDate, 1);
        break;
    }
  }

  return nextDate;
}

/**
 * Formats a decimal amount for storage (ensuring it's a number)
 */
export function formatAmount(amount: string | number): number {
  return typeof amount === 'string' ? parseFloat(amount) : amount;
}
