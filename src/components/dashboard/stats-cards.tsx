'use client';

import { useEffect, useState } from 'react';
import { Repeat, DollarSign, Calendar, FileText } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import { Skeleton } from '@/components/ui/skeleton';

interface SummaryStats {
  monthlyTotal: number;
  yearlyTotal: number;
  activeCount: number;
  inactiveCount: number;
  documentCount: number;
}

interface ApiResponse {
  success: boolean;
  data: SummaryStats;
}

export function StatsCards() {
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
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-card rounded-2xl p-6 shadow-sm border border-border">
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="w-12 h-12 rounded-xl" />
              <Skeleton className="w-20 h-4" />
            </div>
            <Skeleton className="w-24 h-8 mb-1" />
            <Skeleton className="w-32 h-4" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: t('dashboard.total', 'Subscriptions'),
      value: stats?.activeCount || 0,
      subtext: t('dashboard.activeSubscriptions', 'Active Subscriptions'),
      icon: Repeat,
      color: 'bg-teal-100 dark:bg-teal-900/30',
      textColor: 'text-teal-600 dark:text-teal-400',
    },
    {
      label: t('dashboard.documents', 'Documents'),
      value: stats?.documentCount || 0,
      subtext: t('dashboard.trackedDocuments', 'Tracked Documents'),
      icon: FileText,
      color: 'bg-teal-100 dark:bg-teal-900/30',
      textColor: 'text-teal-600 dark:text-teal-400',
    },
    {
      label: t('dashboard.monthly', 'Monthly'),
      value: formatCurrency(stats?.monthlyTotal || 0),
      subtext: t('dashboard.monthlySpending', 'Monthly Spending'),
      icon: DollarSign,
      color: 'bg-blue-100 dark:bg-blue-900/30',
      textColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: t('dashboard.yearly', 'Yearly'),
      value: formatCurrency(stats?.yearlyTotal || 0),
      subtext: t('dashboard.yearlySpending', 'Yearly Spending'),
      icon: Calendar,
      color: 'bg-purple-100 dark:bg-purple-900/30',
      textColor: 'text-purple-600 dark:text-purple-400',
    },
  ];

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card, index) => (
        <div key={index} className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 ${card.color} rounded-xl flex items-center justify-center`}>
              <card.icon className={`h-6 w-6 ${card.textColor}`} />
            </div>
            <span className="text-xs font-medium text-muted-foreground uppercase">
              {card.label}
            </span>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{card.value}</div>
          <div className="text-sm text-muted-foreground">{card.subtext}</div>
        </div>
      ))}
    </div>
  );
}
