import { formatCurrency } from '@/lib/utils';

interface CurrencyDisplayProps {
  amount: number;
  currency: string;
  locale?: string;
  className?: string;
}

export function CurrencyDisplay({ amount, currency, locale, className }: CurrencyDisplayProps) {
  return <span className={className}>{formatCurrency(amount, currency, locale)}</span>;
}
