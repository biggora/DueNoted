'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Wallet } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { DEFAULT_CURRENCY } from '@/lib/constants';

interface SummaryStats {
  monthlyTotal: number;
  yearlyTotal: number;
  activeCount: number;
}

interface ApiResponse {
  success: boolean;
  data: SummaryStats;
}

export function SpendingWidget() {
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLocale();

  useEffect(() => {
    fetch('/api/stats/summary')
      .then((res) => res.json())
      .then((data: ApiResponse) => {
        if (data.success) {
          setStats(data.data);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: DEFAULT_CURRENCY,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          {t('dashboard.spendingOverview', 'Spending Overview')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-muted-foreground">
            {t('dashboard.loading', 'Loading...')}
          </div>
        ) : stats ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {t('dashboard.monthly', 'Monthly')}
                </span>
                <span className="text-xs text-muted-foreground">
                  {stats.activeCount} {t('dashboard.activeSubscriptions', 'active subscriptions')}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold">{formatCurrency(stats.monthlyTotal)}</span>
                <TrendingUp className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {t('dashboard.yearly', 'Yearly')}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t('dashboard.projectedTotal', 'Projected total')}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-semibold text-muted-foreground">
                  {formatCurrency(stats.yearlyTotal)}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
            <Wallet className="h-12 w-12 mb-2 opacity-50" />
            <p>{t('dashboard.noSpendingData', 'No spending data')}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
