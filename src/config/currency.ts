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

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  [Currencies.RUB]: '₽',
  [Currencies.USD]: '$',
  [Currencies.EUR]: '€',
  [Currencies.GBP]: '£',
  [Currencies.TRY]: '₺',
  [Currencies.KZT]: '₸',
  [Currencies.GEL]: '₾',
};

export const SUPPORTED_CURRENCIES: CurrencyCode[] = Object.values(Currencies);

export const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((code) => ({
  value: code,
  labelKey: `currencies.${code}`,
}));

export function getCurrencySymbol(code: string | undefined): string {
  if (!code) return CURRENCY_SYMBOLS[Currencies.USD];
  return CURRENCY_SYMBOLS[code as CurrencyCode] || CURRENCY_SYMBOLS[Currencies.USD];
}
