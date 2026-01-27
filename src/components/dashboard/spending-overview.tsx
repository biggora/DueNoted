import { BarChart2 } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import ContentBlock from '@/components/ui/content-block';
import { useAuth } from '@/hooks/use-auth';
import { useDashboard, CategoryStats } from '@/hooks/use-dashboard';
import { useCurrencyFormat } from '@/hooks/use-currency-format';
import { Skeleton } from '@/components/ui/skeleton';

export function SpendingOverview() {
  const { t } = useLocale();
  const { user } = useAuth();
  const { stats, categoryStats, isLoadingStats, isLoadingCategoryStats } = useDashboard();
  const { formatCurrency } = useCurrencyFormat();

  const isLoading = isLoadingStats || isLoadingCategoryStats;
  const monthlyTotal = stats?.monthlyTotal || 0;

  const sortedCategories = [...categoryStats]
    .filter((item) => item.monthlyTotal > 0)
    .sort((a, b) => b.monthlyTotal - a.monthlyTotal);

  const getCategoryName = (item: CategoryStats) => {
    return item.isSystem
      ? t(`categories.names.${item.categoryName.toLowerCase()}`)
      : item.categoryName;
  };

  return (
    <ContentBlock
      title={t('dashboard.spendingOverview', 'Spending Overview')}
      icon={<BarChart2 className="h-5 w-5" />}
    >
      <div className="mb-4">
        <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
          {isLoading ? (
            <Skeleton className="h-8 w-32" />
          ) : (
            formatCurrency(monthlyTotal, { currency: user?.currency })
          )}
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400">
          {t('dashboard.monthlySpending', 'Monthly Spending')}
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)
        ) : sortedCategories.length > 0 ? (
          sortedCategories.map((item) => (
            <div key={item.categoryId}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">{getCategoryName(item)}</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {formatCurrency(item.monthlyTotal, { currency: user?.currency })}
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="h-2 rounded-full"
                  style={{
                    width: `${monthlyTotal > 0 ? (item.monthlyTotal / monthlyTotal) * 100 : 0}%`,
                    backgroundColor: item.categoryColor,
                  }}
                ></div>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            {t('dashboard.noData', 'No data available')}
          </p>
        )}
      </div>
    </ContentBlock>
  );
}
