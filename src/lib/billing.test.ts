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
      const startDate = addMonths(today, -5);
      // Monthly: -5, -4, -3, -2, -1, 0 (today)
      const nextDate = calculateNextBillingDate(startDate, 'monthly', today);
      expect(nextDate).toEqual(today);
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
