import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { ru, enUS } from 'date-fns/locale';
import type { Locale } from 'date-fns';

type AppLocale = 'ru' | 'en';

const dateFnsLocales: Record<AppLocale, Locale> = {
  ru,
  en: enUS,
};

/**
 * Format a date according to the locale
 */
export function formatDate(date: Date | string, locale: AppLocale = 'ru'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'PPP', { locale: dateFnsLocales[locale] });
}

/**
 * Format a short date according to the locale
 */
export function formatShortDate(date: Date | string, locale: AppLocale = 'ru'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'MMM d, yyyy', { locale: dateFnsLocales[locale] });
}

/**
 * Format a relative date (e.g., "2 days ago")
 */
export function formatRelativeDate(date: Date | string, locale: AppLocale = 'ru'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(dateObj, { locale: dateFnsLocales[locale], addSuffix: true });
}

/**
 * Format currency amount according to the locale
 */
export function formatCurrency(amount: number, currency: string, locale: AppLocale = 'ru'): string {
  const localeMap: Record<AppLocale, string> = {
    ru: 'ru-RU',
    en: 'en-US',
  };

  return new Intl.NumberFormat(localeMap[locale], {
    style: 'currency',
    currency: currency,
  }).format(amount);
}

/**
 * Format a number according to the locale
 */
export function formatNumber(number: number, locale: AppLocale = 'ru'): string {
  const localeMap: Record<AppLocale, string> = {
    ru: 'ru-RU',
    en: 'en-US',
  };

  return new Intl.NumberFormat(localeMap[locale]).format(number);
}

/**
 * Get currency symbol
 */
export function getCurrencySymbol(currency: string): string {
  const symbols: Record<string, string> = {
    RUB: '₽',
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CNY: '¥',
  };
  return symbols[currency] || currency;
}
