import { useCurrencyFormat } from '@/hooks/use-currency-format';

interface CurrencyDisplayProps {
  amount: number;
  currency?: string;
  className?: string;
}

export function CurrencyDisplay({ amount, currency, className }: CurrencyDisplayProps) {
  const { formatCurrency } = useCurrencyFormat();
  return <span className={className}>{formatCurrency(amount, { currency })}</span>;
}
