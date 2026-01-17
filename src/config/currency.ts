export const Currencies = {
  RUB: 'RUB',
  USD: 'USD',
  EUR: 'EUR',
  GBP: 'GBP',
  TRY: 'TRY',
  KZT: 'KZT',
  GEL: 'GEL',
} as const;

export type CurrencyCode = (typeof Currencies)[keyof typeof Currencies];

export const SUPPORTED_CURRENCIES: CurrencyCode[] = Object.values(Currencies);

export const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((code) => ({
  value: code,
  labelKey: `currencies.${code}`,
}));
