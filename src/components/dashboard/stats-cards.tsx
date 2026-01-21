'use client';

import { useEffect, useState } from 'react';
import { Repeat, DollarSign, Calendar, FileText, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface SummaryStats {
  monthlyTotal: number;
  yearlyTotal: number;
  monthlyChange: number;
  yearlyChange: number;
  activeCount: number;
  inactiveCount: number;
  documentCount: number;
  expiredDocumentCount?: number;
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

  const expiredCount = stats?.expiredDocumentCount || 0;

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
      subtext:
        expiredCount > 0
          ? t('dashboard.expiredDocumentsNotice', `${expiredCount} Expired Documents`)
          : t('dashboard.trackedDocuments', 'Tracked Documents'),
      icon: FileText,
      color:
        expiredCount > 0 ? 'bg-red-100 dark:bg-red-900/40' : 'bg-amber-100 dark:bg-amber-900/30',
      textColor:
        expiredCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400',
      borderColor: expiredCount > 0 ? 'border-red-200 dark:border-red-900/50' : 'border-border',
    },
    {
      label: t('dashboard.monthly', 'Monthly'),
      value: formatCurrency(stats?.monthlyTotal || 0),
      subtext: t('dashboard.monthlySpending', 'Monthly Spending'),
      icon: DollarSign,
      color: 'bg-blue-100 dark:bg-blue-900/30',
      textColor: 'text-blue-600 dark:text-blue-400',
      trend: stats?.monthlyChange,
    },
    {
      label: t('dashboard.yearly', 'Yearly'),
      value: formatCurrency(stats?.yearlyTotal || 0),
      subtext: t('dashboard.yearlySpending', 'Yearly Spending'),
      icon: Calendar,
      color: 'bg-indigo-100 dark:bg-indigo-900/30',
      textColor: 'text-indigo-600 dark:text-indigo-400',
      trend: stats?.yearlyChange,
    },
  ];

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card, index) => (
        <div
          key={index}
          className={cn(
            'bg-card rounded-2xl p-6 shadow-sm border transition-all',
            card.borderColor || 'border-border'
          )}
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 ${card.color} rounded-xl flex items-center justify-center`}>
              <card.icon className={`h-6 w-6 ${card.textColor}`} />
            </div>
            <span className="text-xs font-medium text-muted-foreground uppercase">
              {card.label}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <div className="text-3xl font-bold text-foreground">{card.value}</div>
            {card.trend !== undefined && card.trend !== 0 && (
              <div
                className={`flex items-center text-xs font-medium ${
                  card.trend > 0 ? 'text-red-500' : 'text-emerald-500'
                }`}
              >
                {card.trend > 0 ? (
                  <ArrowUpRight className="h-3 w-3 mr-0.5" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 mr-0.5" />
                )}
                {Math.abs(card.trend)}%
              </div>
            )}
          </div>
          <div className="text-sm text-muted-foreground">{card.subtext}</div>
        </div>
      ))}
    </div>
  );
}
