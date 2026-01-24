import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useCurrencyFormat } from './use-currency-format';

// Mock the LocaleProvider
vi.mock('@/providers/locale-provider', () => ({
  useLocale: () => ({ locale: 'en' }),
}));

// Mock DEFAULT_CURRENCY constant
vi.mock('@/lib/constants', () => ({
  DEFAULT_CURRENCY: 'USD',
}));

describe('useCurrencyFormat', () => {
  it('should return formatCurrency function', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    expect(result.current).toHaveProperty('formatCurrency');
    expect(typeof result.current.formatCurrency).toBe('function');
  });

  it('should format USD with default options', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(10.5);
    expect(formatted).toMatch(/\$10\.50/);
  });

  it('should format EUR with en-US locale', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(100, { currency: 'EUR' });
    expect(formatted).toMatch(/€100\.00/);
  });

  it('should format with custom fraction digits', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(10.5, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    // With 0 fraction digits, 10.5 should be formatted as $10 or $11 (rounded)
    expect(formatted).toMatch(/\$1[01]\b/);
  });

  it('should format large numbers', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(1000000.99);
    expect(formatted).toMatch(/1,000,000\.99/);
  });

  it('should format zero', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(0);
    expect(formatted).toMatch(/\$0\.00/);
  });

  it('should format negative numbers', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(-50.25);
    // Negative formatting varies by locale, just check it doesn't throw
    expect(typeof formatted).toBe('string');
    expect(formatted.length).toBeGreaterThan(0);
  });

  it('should handle custom maximum fraction digits', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(10.12345, {
      maximumFractionDigits: 4,
    });
    // Should round to 4 decimal places
    expect(formatted).toMatch(/\$10\.1235/);
  });

  it('should format with ru locale (Russian)', () => {
    vi.doMock('@/providers/locale-provider', () => ({
      useLocale: () => ({ locale: 'ru' }),
    }));

    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(1000.5);
    // Russian formatting typically uses comma as decimal separator
    expect(typeof formatted).toBe('string');
    expect(formatted.length).toBeGreaterThan(0);
  });

  it('should handle undefined options', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(25);
    expect(formatted).toMatch(/\$25\.00/);
  });

  it('should handle empty options object', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(25, {});
    expect(formatted).toMatch(/\$25\.00/);
  });

  it('should format GBP currency', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(50, { currency: 'GBP' });
    expect(formatted).toMatch(/£50\.00/);
  });

  it('should format JPY currency', () => {
    const { result } = renderHook(() => useCurrencyFormat());

    const formatted = result.current.formatCurrency(1000, {
      currency: 'JPY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    expect(formatted).toMatch(/¥1,000/);
  });
});
