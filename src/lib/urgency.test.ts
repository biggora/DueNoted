import { describe, it, expect } from 'vitest';
import { getUrgencyLevel, getUrgencyColorClass } from './urgency';
import { addDays, startOfDay } from 'date-fns';

describe('urgency', () => {
  describe('getUrgencyLevel', () => {
    const today = startOfDay(new Date());

    it('should return expired for past dates', () => {
      const past = addDays(today, -1);
      expect(getUrgencyLevel(past)).toBe('expired');
    });

    it('should return urgent for dates within 7 days', () => {
      const soon = addDays(today, 3);
      expect(getUrgencyLevel(soon)).toBe('urgent');
      expect(getUrgencyLevel(today)).toBe('urgent');
      expect(getUrgencyLevel(addDays(today, 7))).toBe('urgent');
    });

    it('should return warning for dates within 30 days', () => {
      const mid = addDays(today, 15);
      expect(getUrgencyLevel(mid)).toBe('warning');
      expect(getUrgencyLevel(addDays(today, 30))).toBe('warning');
    });

    it('should return normal for dates beyond 30 days', () => {
      const far = addDays(today, 31);
      expect(getUrgencyLevel(far)).toBe('normal');
    });

    it('should handle numeric input as days', () => {
      expect(getUrgencyLevel(-1)).toBe('expired');
      expect(getUrgencyLevel(5)).toBe('urgent');
      expect(getUrgencyLevel(20)).toBe('warning');
      expect(getUrgencyLevel(40)).toBe('normal');
    });
  });

  describe('getUrgencyColorClass', () => {
    it('should return correct CSS classes', () => {
      expect(getUrgencyColorClass('expired')).toContain('bg-destructive');
      expect(getUrgencyColorClass('urgent')).toContain('bg-destructive');
      expect(getUrgencyColorClass('warning')).toContain('bg-yellow-500');
      expect(getUrgencyColorClass('normal')).toContain('bg-green-500');
    });
  });
});
