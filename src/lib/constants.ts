import { Currencies, SystemLocales, UserThemes, LocaleCode } from '@/config';

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'DueNoted';

export const DEFAULT_CURRENCY = Currencies.USD;

export const DEFAULT_LOCALE: LocaleCode =
  (process.env.NEXT_PUBLIC_DEFAULT_LOCALE as LocaleCode) || SystemLocales.EN.CODE;

export const DEFAULT_THEME = UserThemes.SYSTEM;

export const COOKIE_NAME_JWT = 'duenoted-jwt';
export const COOKIE_NAME_THEME = DEFAULT_THEME;

export const NEXT_BILLING_DATE = 'nextBillingDate';
export const DEFAULT_BILLING_INTERVAL = 'monthly';
export const ITEMS_PER_PAGE = 12;
