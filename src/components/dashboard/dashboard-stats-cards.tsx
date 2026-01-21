'use client';

import { useEffect, useState } from 'react';
import { CreditCard, FileText, DollarSign, Calendar } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/shared/stat-card';

interface SummaryStats {
  monthlyTotal: number;
  yearlyTotal: number;
  monthlyChange: number;
  yearlyChange: number;
  activeCount: number;
  inactiveCount: number;
  documentCount: number;
  upcomingCount: number;
  actionNeededCount: number;
  expiredDocumentCount?: number;
}

interface ApiResponse {
  success: boolean;
  data: SummaryStats;
}

export function DashboardStatsCards() {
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
      .catch(console.error)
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

  const cards = [
    {
      label: t('common.subscriptions', 'Subscriptions'),
      value: stats?.activeCount || 0,
      subtext: t('dashboard.activeSubscriptions', 'active subscriptions'),
      icon: CreditCard,
      iconBgClass: 'bg-teal-100 dark:bg-teal-900/30',
      iconColorClass: 'text-teal-600 dark:text-teal-400',
    },
    {
      label: t('common.documents', 'Documents'),
      value: stats?.documentCount || 0,
      subtext: expiredText,
      icon: FileText,
      iconBgClass: 'bg-orange-100 dark:bg-orange-900/30',
      iconColorClass: 'text-orange-600 dark:text-orange-400',
    },
    {
      label: t('dashboard.month', 'Month'),
      value: formatCurrency(stats?.monthlyTotal || 0),
      subtext: t('dashboard.monthlySpending', 'Monthly Spending'),
      icon: DollarSign,
      iconBgClass: 'bg-yellow-100 dark:bg-yellow-900/30',
      iconColorClass: 'text-yellow-600 dark:text-yellow-400',
    },
    {
      label: t('dashboard.year', 'Year'),
      value: formatCurrency(stats?.yearlyTotal || 0),
      subtext: t('dashboard.yearlySpending', 'Yearly Spending'),
      icon: Calendar,
      iconBgClass: 'bg-teal-100 dark:bg-teal-900/30',
      iconColorClass: 'text-teal-600 dark:text-teal-400',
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
