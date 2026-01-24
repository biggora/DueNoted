import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { ru, enUS } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import { readFileSync } from 'fs';
import { join } from 'path';
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from '@/config';
import type { LocaleCode } from '@/config';
import { logger } from '@/lib/logger';

// Translation cache
const translationsCache: Record<LocaleCode, Record<string, unknown>> = {} as Record<
  LocaleCode,
  Record<string, unknown>
>;

// Initialize cache for all supported locales
for (const locale of SUPPORTED_LOCALES) {
  translationsCache[locale] = {};
}

/**
 * Validate and normalize locale, return default if unsupported
 */
export function normalizeLocale(locale: string): LocaleCode {
  return SUPPORTED_LOCALES.includes(locale as LocaleCode) ? (locale as LocaleCode) : DEFAULT_LOCALE;
}

/**
 * Load translations from JSON file
 */
function loadTranslations(locale: LocaleCode): Record<string, unknown> {
  if (translationsCache[locale] && Object.keys(translationsCache[locale]).length > 0) {
    return translationsCache[locale];
  }

  try {
    const publicPath = join(process.cwd(), 'public', 'locales', `${locale}.json`);
    const content = readFileSync(publicPath, 'utf-8');
    translationsCache[locale] = JSON.parse(content);
    return translationsCache[locale];
  } catch (error) {
    logger.error({ error, locale }, 'Failed to load translations');
    return {};
  }
}

/**
 * Get translated string with placeholder replacement
 * @param key Translation key in dot notation (e.g., 'notifications.cron.documentExpiringTitle')
 * @param locale Target locale (will be normalized if invalid)
 * @param params Object with placeholder values (e.g., { name: 'Passport' })
 * @returns Translated string with replaced placeholders
 *
 * @example
 * t('notifications.cron.documentExpiringTitle', 'ru', { name: 'Passport' })
 * // → "Истекает срок действия: Passport"
 */
export function t(
  key: string,
  locale: LocaleCode = DEFAULT_LOCALE,
  params: Record<string, string | number> = {}
): string {
  const normalizedLocale = normalizeLocale(locale);
  const translations = loadTranslations(normalizedLocale);
  const keys = key.split('.');
  let value: unknown = translations;

  for (const k of keys) {
    value = (value as Record<string, unknown>)?.[k];
    if (value === undefined) return key;
  }

  if (typeof value !== 'string') return key;

  // Replace placeholders like {name}, {date}, {days}
  return value.replace(/\{(\w+)\}/g, (_match, paramKey) => {
    return params[paramKey] !== undefined ? String(params[paramKey]) : `{${paramKey}}`;
  });
}

// Mapping of locale codes to date-fns Locale objects
// Extend this mapping when adding new languages
const dateFnsLocales: Record<LocaleCode, Locale> = {
  ru,
  en: enUS,
};

/**
 * Format a date according to the locale
 */
export function formatDate(date: Date | string, locale: LocaleCode = DEFAULT_LOCALE): string {
  const normalizedLocale = normalizeLocale(locale);
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'PPP', { locale: dateFnsLocales[normalizedLocale] });
}

/**
 * Format a short date according to the locale
 */
export function formatShortDate(date: Date | string, locale: LocaleCode = DEFAULT_LOCALE): string {
  const normalizedLocale = normalizeLocale(locale);
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'MMM d, yyyy', { locale: dateFnsLocales[normalizedLocale] });
}

/**
 * Format a relative date (e.g., "2 days ago")
 */
export function formatRelativeDate(
  date: Date | string,
  locale: LocaleCode = DEFAULT_LOCALE
): string {
  const normalizedLocale = normalizeLocale(locale);
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(dateObj, {
    locale: dateFnsLocales[normalizedLocale],
    addSuffix: true,
  });
}

/**
 * Format currency amount according to the locale
 */
export function formatCurrency(
  amount: number,
  currency: string,
  locale: LocaleCode = DEFAULT_LOCALE
): string {
  const normalizedLocale = normalizeLocale(locale);
  const localeMap: Record<string, string> = {
    ru: 'ru-RU',
    en: 'en-US',
  };

  const intlLocale = localeMap[normalizedLocale] || normalizedLocale;
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency: currency,
  }).format(amount);
}

/**
 * Format a number according to the locale
 */
export function formatNumber(number: number, locale: LocaleCode = DEFAULT_LOCALE): string {
  const normalizedLocale = normalizeLocale(locale);
  const localeMap: Record<string, string> = {
    ru: 'ru-RU',
    en: 'en-US',
  };

  const intlLocale = localeMap[normalizedLocale] || normalizedLocale;
  return new Intl.NumberFormat(intlLocale).format(number);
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
