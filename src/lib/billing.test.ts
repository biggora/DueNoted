import { describe, it, expect, vi } from 'vitest';
vi.unmock('@/lib/billing');
import { calculateNextBillingDate, formatAmount } from './billing';
import { addDays, addWeeks, addMonths, addYears, startOfDay } from 'date-fns';

describe('billing', () => {
  describe('calculateNextBillingDate', () => {
    const today = startOfDay(new Date());

    it('should return start date if it is in the future', () => {
      const startDate = addDays(today, 5);
      const nextDate = calculateNextBillingDate(startDate, 'monthly', today);
      expect(nextDate).toEqual(startDate);
    });

    it('should return start date if it is today', () => {
      const nextDate = calculateNextBillingDate(today, 'monthly', today);
      expect(nextDate).toEqual(today);
    });

    it('should calculate next daily billing date if start date is in past', () => {
      const startDate = addDays(today, -1);
      const nextDate = calculateNextBillingDate(startDate, 'daily', today);
      expect(nextDate).toEqual(today);
    });

    it('should calculate next weekly billing date if start date is in past', () => {
      const startDate = addWeeks(today, -1);
      const nextDate = calculateNextBillingDate(startDate, 'weekly', today);
      expect(nextDate).toEqual(today);
    });

    it('should calculate next monthly billing date if start date is in past', () => {
      const startDate = addMonths(today, -1);
      const nextDate = calculateNextBillingDate(startDate, 'monthly', today);
      expect(nextDate).toEqual(today);
    });

    it('should calculate next quarterly billing date if start date is in past', () => {
      const startDate = addMonths(today, -3);
      const nextDate = calculateNextBillingDate(startDate, 'quarterly', today);
      expect(nextDate).toEqual(today);
    });

    it('should calculate next semiannual billing date if start date is in past', () => {
      const startDate = addMonths(today, -6);
      const nextDate = calculateNextBillingDate(startDate, 'semiannual', today);
      expect(nextDate).toEqual(today);
    });

    it('should calculate next yearly billing date if start date is in past', () => {
      const startDate = addYears(today, -1);
      const nextDate = calculateNextBillingDate(startDate, 'yearly', today);
      expect(nextDate).toEqual(today);
    });

    it('should skip multiple cycles if needed', () => {
      // Use a fixed date (15th) to avoid month-end edge cases
      // (e.g., Jan 31 - 5 months = Aug 31, but Aug 31 + 5 months = Jan 30 due to Sept having 30 days)
      const fixedDate = startOfDay(new Date(2026, 0, 15)); // Jan 15, 2026
      const startDate = addMonths(fixedDate, -5); // Aug 15, 2025
      // Monthly: -5, -4, -3, -2, -1, 0 (fixedDate)
      const nextDate = calculateNextBillingDate(startDate, 'monthly', fixedDate);
      expect(nextDate).toEqual(fixedDate);
    });

    it('should not drift for month-end monthly anchors', () => {
      // Anchor on Jan 31; computing from the original anchor keeps the 31st
      // where the target month allows it (March), rather than drifting to Feb 28.
      const startDate = startOfDay(new Date(2026, 0, 31)); // Jan 31, 2026
      const from = startOfDay(new Date(2026, 2, 1)); // Mar 1, 2026
      const nextDate = calculateNextBillingDate(startDate, 'monthly', from);
      expect(nextDate).toEqual(startOfDay(new Date(2026, 2, 31))); // Mar 31, 2026
    });

    it('should handle yearly leap-year anchors (Feb 29)', () => {
      // Anchor on Feb 29, 2024 (leap year). One year later is a non-leap year,
      // so date-fns clamps to Feb 28, 2025.
      const startDate = startOfDay(new Date(2024, 1, 29)); // Feb 29, 2024
      const from = startOfDay(new Date(2025, 0, 1)); // Jan 1, 2025
      const nextDate = calculateNextBillingDate(startDate, 'yearly', from);
      expect(nextDate).toEqual(startOfDay(new Date(2025, 1, 28))); // Feb 28, 2025
    });

    it('should throw on an invalid billing cycle instead of looping forever', () => {
      const startDate = addDays(today, -10);
      expect(() =>
        calculateNextBillingDate(startDate, 'fortnightly' as unknown as 'daily', today)
      ).toThrow(/invalid billing cycle/i);
    });
  });

  describe('formatAmount', () => {
    it('should handle strings', () => {
      expect(formatAmount('10.50')).toBe(10.5);
    });

    it('should handle numbers', () => {
      expect(formatAmount(10.5)).toBe(10.5);
    });
  });
});
