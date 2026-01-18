import { describe, it, expect } from 'vitest';
import { cn, formatCurrency } from './utils';

describe('utils', () => {
  describe('cn', () => {
    it('should merge tailwind classes', () => {
      expect(cn('px-2 py-2', 'px-4')).toBe('py-2 px-4');
    });

    it('should handle conditional classes', () => {
      expect(cn('px-2', true && 'py-2', false && 'm-2')).toBe('px-2 py-2');
    });

    it('should handle undefined and null', () => {
      expect(cn('px-2', undefined, null)).toBe('px-2');
    });
  });

  describe('formatCurrency', () => {
    it('should format USD by default', () => {
      // Use a regex or check for parts because formatting might vary slightly by platform/Node version
      // In some environments it might be "$10.00", in others "US$10.00" or similar depending on LC_ALL
      const formatted = formatCurrency(10);
      expect(formatted).toMatch(/\$10\.00/);
    });

    it('should format EUR with en-US locale', () => {
      const formatted = formatCurrency(10, 'EUR', 'en-US');
      expect(formatted).toMatch(/€10\.00/);
    });

    it('should format EUR with de-DE locale', () => {
      const formatted = formatCurrency(10, 'EUR', 'de-DE');
      // Germans use comma as decimal separator
      // Note: whitespace might be non-breaking space
      expect(formatted.replace(/\s/g, ' ')).toMatch(/10,00 €/);
    });
  });
});
