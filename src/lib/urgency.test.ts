import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getDaysUntil, getUrgencyLevel, getUrgencyColorClass, UrgencyRules } from './urgency';
import { startOfDay, addDays, subDays } from 'date-fns';

describe('urgency', () => {
  const today = startOfDay(new Date());

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(today);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('getDaysUntil', () => {
    it('should return the number directly if input is a number', () => {
      expect(getDaysUntil(5)).toBe(5);
      expect(getDaysUntil(-2)).toBe(-2);
    });

    it('should calculate days until from a Date object', () => {
      const fiveDaysLater = addDays(today, 5);
      expect(getDaysUntil(fiveDaysLater)).toBe(5);
    });

    it('should calculate days until from a string date', () => {
      const threeDaysLater = addDays(today, 3);
      const dateString = threeDaysLater.toISOString();
      expect(getDaysUntil(dateString)).toBe(3);
    });

    it('should return negative days for past dates', () => {
      const twoDaysAgo = subDays(today, 2);
      expect(getDaysUntil(twoDaysAgo)).toBe(-2);
    });

    it('should return 0 for today', () => {
      expect(getDaysUntil(today)).toBe(0);
    });
  });

  describe('getUrgencyLevel', () => {
    it('should return "expired" for negative days', () => {
      expect(getUrgencyLevel(-1)).toBe('expired');
    });

    it('should return "urgent" for days <= 7', () => {
      expect(getUrgencyLevel(0)).toBe('urgent');
      expect(getUrgencyLevel(7)).toBe('urgent');
    });

    it('should return "warning" for days <= 30', () => {
      expect(getUrgencyLevel(8)).toBe('warning');
      expect(getUrgencyLevel(30)).toBe('warning');
    });

    it('should return "normal" for days > 30', () => {
      expect(getUrgencyLevel(31)).toBe('normal');
    });
  });

  describe('UrgencyRules', () => {
    describe('subscription', () => {
      it('should return "expired" if days < 0', () => {
        expect(UrgencyRules.subscription(-1, 'monthly')).toBe('expired');
      });

      it('should handle daily billing cycle', () => {
        expect(UrgencyRules.subscription(0, 'daily')).toBe('urgent');
        expect(UrgencyRules.subscription(5, 'daily')).toBe('urgent');
      });

      it('should handle weekly billing cycle', () => {
        expect(UrgencyRules.subscription(0, 'weekly')).toBe('urgent');
        expect(UrgencyRules.subscription(1.5, 'weekly')).toBe('warning');
        expect(UrgencyRules.subscription(3, 'weekly')).toBe('normal');
      });

      it('should handle monthly billing cycle', () => {
        expect(UrgencyRules.subscription(2, 'monthly')).toBe('urgent');
        expect(UrgencyRules.subscription(4, 'monthly')).toBe('warning');
        expect(UrgencyRules.subscription(6, 'monthly')).toBe('normal');
      });

      it('should handle quarterly billing cycle', () => {
        expect(UrgencyRules.subscription(4, 'quarterly')).toBe('urgent');
        expect(UrgencyRules.subscription(9, 'quarterly')).toBe('warning');
        expect(UrgencyRules.subscription(11, 'quarterly')).toBe('normal');
      });

      it('should handle semiannual billing cycle', () => {
        expect(UrgencyRules.subscription(5, 'semiannual')).toBe('urgent');
        expect(UrgencyRules.subscription(11, 'semiannual')).toBe('warning');
        expect(UrgencyRules.subscription(13, 'semiannual')).toBe('normal');
      });

      it('should handle yearly billing cycle', () => {
        expect(UrgencyRules.subscription(6, 'yearly')).toBe('urgent');
        expect(UrgencyRules.subscription(13, 'yearly')).toBe('warning');
        expect(UrgencyRules.subscription(15, 'yearly')).toBe('normal');
      });

      it('should return "normal" if no billing cycle is provided and days >= 0', () => {
        expect(UrgencyRules.subscription(5)).toBe('normal');
      });
    });

    describe('document', () => {
      it('should return "expired" for negative days', () => {
        expect(UrgencyRules.document(-1)).toBe('expired');
      });

      it('should return "urgent" for days < 10', () => {
        expect(UrgencyRules.document(0)).toBe('urgent');
        expect(UrgencyRules.document(9)).toBe('urgent');
      });

      it('should return "warning" for days < 30', () => {
        expect(UrgencyRules.document(10)).toBe('warning');
        expect(UrgencyRules.document(29)).toBe('warning');
      });

      it('should return "normal" for days >= 30', () => {
        expect(UrgencyRules.document(30)).toBe('normal');
      });
    });

    describe('reminder', () => {
      it('should return "expired" for negative days', () => {
        expect(UrgencyRules.reminder(-1)).toBe('expired');
      });

      it('should return "urgent" for days < 3', () => {
        expect(UrgencyRules.reminder(0)).toBe('urgent');
        expect(UrgencyRules.reminder(2)).toBe('urgent');
      });

      it('should return "warning" for days < 5', () => {
        expect(UrgencyRules.reminder(3)).toBe('warning');
        expect(UrgencyRules.reminder(4)).toBe('warning');
      });

      it('should return "normal" for days >= 5', () => {
        expect(UrgencyRules.reminder(5)).toBe('normal');
      });
    });
  });

  describe('getUrgencyColorClass', () => {
    it('should return destructive classes for "expired"', () => {
      expect(getUrgencyColorClass('expired')).toContain('bg-destructive');
    });

    it('should return destructive classes for "urgent"', () => {
      expect(getUrgencyColorClass('urgent')).toContain('bg-destructive');
    });

    it('should return yellow classes for "warning"', () => {
      expect(getUrgencyColorClass('warning')).toContain('bg-yellow-500');
    });

    it('should return green classes for "normal"', () => {
      expect(getUrgencyColorClass('normal')).toContain('bg-green-500');
    });

    it('should return secondary classes for unknown levels', () => {
      // @ts-expect-error - testing invalid input
      expect(getUrgencyColorClass('unknown')).toContain('bg-secondary');
    });
  });
});
