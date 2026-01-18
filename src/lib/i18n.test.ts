import { describe, it, expect } from 'vitest';
import {
  formatDate,
  formatShortDate,
  formatRelativeDate,
  formatCurrency,
  formatNumber,
  getCurrencySymbol,
} from './i18n';

describe('i18n', () => {
  const testDate = new Date('2024-05-20T12:00:00Z');

  describe('formatDate', () => {
    it('should format date in RU', () => {
      const formatted = formatDate(testDate, 'ru');
      expect(formatted).toContain('2024');
      // Russian 'PPP' format usually includes month name in nominative or genitive
      expect(formatted).toMatch(/[а-яА-Я]+/);
    });

    it('should format date in EN', () => {
      const formatted = formatDate(testDate, 'en');
      expect(formatted).toContain('May 20th, 2024');
    });
  });

  describe('formatShortDate', () => {
    it('should format short date in EN', () => {
      const formatted = formatShortDate(testDate, 'en');
      expect(formatted).toBe('May 20, 2024');
    });
  });

  describe('formatRelativeDate', () => {
    it('should format relative date', () => {
      const now = new Date();
      const past = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000); // 2 days ago
      const formatted = formatRelativeDate(past, 'en');
      expect(formatted).toBe('2 days ago');
    });
  });

  describe('formatCurrency', () => {
    it('should format RUB correctly', () => {
      const formatted = formatCurrency(100, 'RUB', 'ru');
      // Note: Intl formatting might use non-breaking spaces
      expect(formatted.replace(/\s/g, ' ')).toMatch(/100,00 ₽/);
    });

    it('should format USD correctly', () => {
      const formatted = formatCurrency(100, 'USD', 'en');
      expect(formatted).toMatch(/\$100\.00/);
    });
  });

  describe('formatNumber', () => {
    it('should format number with RU locale', () => {
      const formatted = formatNumber(1234.56, 'ru');
      // Russian uses space as thousand separator and comma as decimal
      expect(formatted.replace(/\s/g, ' ')).toBe('1 234,56');
    });
  });

  describe('getCurrencySymbol', () => {
    it('should return correct symbols', () => {
      expect(getCurrencySymbol('RUB')).toBe('₽');
      expect(getCurrencySymbol('USD')).toBe('$');
      expect(getCurrencySymbol('EUR')).toBe('€');
      expect(getCurrencySymbol('UNKNOWN')).toBe('UNKNOWN');
    });
  });
});
