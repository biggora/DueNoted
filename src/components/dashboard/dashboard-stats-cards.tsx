'use client';

import { useEffect } from 'react';
import { Calendar, CreditCard, FileText } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { useCurrencyFormat } from '@/hooks/use-currency-format';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/shared/stat-card';
import { useAuth } from '@/hooks/use-auth';
import { getCurrencySymbol } from '@/config/currency';

import { useDashboard } from '@/hooks/use-dashboard';

export function DashboardStatsCards() {
  const { stats, isLoadingStats, refreshStats } = useDashboard();
  const { t } = useLocale();
  const { formatCurrency } = useCurrencyFormat();
  const { user } = useAuth();

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  if (isLoadingStats) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-start gap-4">
              <Skeleton className="w-12 h-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="w-20 h-3" />
                <Skeleton className="w-16 h-7" />
                <Skeleton className="w-28 h-4" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const expiredText =
    (stats?.expiredDocumentCount || 0) > 0
      ? `${stats?.expiredDocumentCount} ${t('dashboard.expired', 'Expired Documents')}`
      : t('dashboard.allValid', 'All documents valid');

  const currencySymbol = getCurrencySymbol(user?.currency);

  const cards = [
    {
      label: t('common.subscriptions', 'Subscriptions'),
      value: stats?.activeCount || 0,
      subtext: t('dashboard.activeSubscriptions', 'active subscriptions'),
      icon: CreditCard,
      iconBgClass: 'bg-chart-1/20',
      iconColorClass: 'text-teal-700 dark:text-teal-300',
    },
    {
      label: t('common.documents', 'Documents'),
      value: stats?.documentCount || 0,
      subtext: expiredText,
      icon: FileText,
      iconBgClass: 'bg-chart-2/20',
      iconColorClass: 'text-orange-700 dark:text-orange-300',
    },
    {
      label: t('dashboard.month', 'Month'),
      value: formatCurrency(stats?.monthlyTotal || 0, { currency: user?.currency }),
      subtext: t('dashboard.monthlySpending', 'Monthly Spending'),
      icon: () => (
        <span className="text-xl font-bold leading-none select-none">{currencySymbol}</span>
      ),
      iconBgClass: 'bg-chart-4/20',
      iconColorClass: 'text-amber-700 dark:text-amber-300',
    },
    {
      label: t('dashboard.year', 'Year'),
      value: formatCurrency(stats?.yearlyTotal || 0, { currency: user?.currency }),
      subtext: t('dashboard.yearlySpending', 'Yearly Spending'),
      icon: Calendar,
      iconBgClass: 'bg-chart-3/20',
      iconColorClass: 'text-sky-700 dark:text-sky-300',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => (
        <StatCard
          key={index}
          label={card.label}
          value={card.value}
          subtext={card.subtext}
          icon={card.icon}
          iconBgClass={card.iconBgClass}
          iconColorClass={card.iconColorClass}
        />
      ))}
    </div>
  );
}
