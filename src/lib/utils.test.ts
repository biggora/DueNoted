import { describe, it, expect } from 'vitest';
import { cn, capitalize, formatCurrency } from './utils';

describe('utils', () => {
  describe('cn', () => {
    it('should merge tailwind classes correctly', () => {
      expect(cn('px-2', 'py-2')).toBe('px-2 py-2');
      expect(cn('px-2 py-2', 'p-4')).toBe('p-4'); // tailwind-merge handles conflict
      expect(cn('px-2', false && 'py-2', 'm-1')).toBe('px-2 m-1');
    });
  });

  describe('capitalize', () => {
    it('should capitalize the first letter', () => {
      expect(capitalize('hello')).toBe('Hello');
      expect(capitalize('WORLD')).toBe('WORLD');
    });

    it('should handle empty strings', () => {
      expect(capitalize('')).toBe('');
    });
  });

  describe('formatCurrency', () => {
    it('should format USD by default', () => {
      const result = formatCurrency(10.5);
      // Use hex code for non-breaking space if needed, but normally just checking inclusion is safer across environments
      expect(result).toContain('$10.50');
    });

    it('should format EUR with custom locale', () => {
      const result = formatCurrency(100, 'EUR', 'de-DE');
      // German format is usually 100,00 €
      expect(result).toMatch(/100,00\s*€/);
    });

    it('should handle zero and negative values', () => {
      expect(formatCurrency(0)).toContain('$0.00');
      expect(formatCurrency(-5)).toContain('-$5.00');
    });
  });
});
