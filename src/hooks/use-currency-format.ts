import { useCallback } from 'react';
import { useLocale } from '@/providers/locale-provider';
import { DEFAULT_CURRENCY } from '@/lib/constants';

interface CurrencyFormatOptions {
  currency?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

export function useCurrencyFormat() {
  const { locale } = useLocale();

  const formatCurrency = useCallback(
    (amount: number, options?: CurrencyFormatOptions) => {
      const {
        currency = DEFAULT_CURRENCY,
        minimumFractionDigits = 2,
        maximumFractionDigits = 2,
      } = options || {};

      return new Intl.NumberFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits,
        maximumFractionDigits,
      }).format(amount);
    },
    [locale]
  );

  return { formatCurrency };
}
