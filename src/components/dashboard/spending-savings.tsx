'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { clientLogger } from '@/lib/client-logger';

interface SummaryStats {
  monthlyTotal: number;
  yearlyTotal: number;
  monthlyChange: number;
  yearlyChange: number;
  activeCount: number;
  inactiveCount: number;
}

interface ApiResponse {
  success: boolean;
  data: SummaryStats;
}

export function SpendingSavings() {
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { t, locale } = useLocale();

  useEffect(() => {
    fetch('/api/stats/summary')
      .then((res) => res.json())
      .then((data: ApiResponse) => {
        if (data.success) {
          setStats(data.data);
        }
      })
      .catch((err) =>
        clientLogger.error('Failed to fetch spending stats', { context: 'SpendingSavings', err })
      )
      .finally(() => setIsLoading(false));
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
      style: 'currency',
      currency: DEFAULT_CURRENCY,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border p-5">
        <Skeleton className="w-40 h-6 mb-4" />
        <Skeleton className="w-24 h-3 mb-2" />
        <Skeleton className="w-32 h-8 mb-4" />
        <Skeleton className="w-full h-20 rounded-lg" />
      </div>
    );
  }

  const monthlyTotal = stats?.monthlyTotal || 0;
  const monthlyChange = stats?.monthlyChange || 0;

  // Calculate potential savings (estimate ~10-15% of monthly spend as potential savings)
  const potentialSavings = monthlyTotal * 0.12;

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h3 className="text-lg font-bold text-foreground mb-4">
        {t('dashboard.spendingSavings', 'Spending & Savings')}
      </h3>

      {/* Monthly total with trend */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm text-muted-foreground">
            {t('dashboard.totalMonthlySpending', 'Total Monthly Spending')}
          </span>
          {monthlyChange !== 0 && (
            <div
              className={cn(
                'flex items-center gap-1 text-xs font-medium',
                monthlyChange > 0 ? 'text-red-500' : 'text-emerald-500'
              )}
            >
              <TrendingUp className={cn('w-3 h-3', monthlyChange < 0 && 'rotate-180')} />
              {t('dashboard.trend', 'Trend')}
            </div>
          )}
        </div>
        <div className="text-3xl font-bold text-foreground tracking-tight">
          {formatCurrency(monthlyTotal)}
        </div>
      </div>

      {/* Savings opportunity card */}
      {potentialSavings > 10 && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
              <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h4 className="font-semibold text-emerald-800 dark:text-emerald-300 text-sm">
                {t('dashboard.savingsOpportunity', 'Savings Opportunity')}
              </h4>
              <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">
                {t('dashboard.potentialSavings', 'Potential Savings')}:{' '}
                <span className="font-bold">{formatCurrency(potentialSavings)}</span>
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-1">
                {t('dashboard.reviewUnused', 'Review unused subscriptions and negotiate renewals.')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
