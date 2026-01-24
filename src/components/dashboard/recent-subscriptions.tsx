'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/providers/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { format } from 'date-fns';
import { EmptyState } from '@/components/shared/empty-state';
import { cn } from '@/lib/utils';
import { clientLogger } from '@/lib/client-logger';

interface Category {
  id: string;
  name: string;
  color: string;
}

interface Subscription {
  id: string;
  name: string;
  amount: number;
  currency: string;
  billingCycle: string;
  nextBillingDate: string;
  category: Category;
  isActive: boolean;
}

interface ApiResponse {
  success: boolean;
  data: Subscription[];
}

export function RecentSubscriptions() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t, locale } = useLocale();

  useEffect(() => {
    // Fetch upcoming subscriptions
    fetch('/api/subscriptions?limit=6&sortBy=nextBillingDate&sortOrder=asc&status=active')
      .then((res) => res.json())
      .then((data: ApiResponse) => {
        if (data.success) {
          setSubscriptions(data.data);
        }
      })
      .catch((err) =>
        clientLogger.error('Failed to fetch recent subscriptions', {
          context: 'RecentSubscriptions',
          err,
        })
      )
      .finally(() => setIsLoading(false));
  }, []);

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
      style: 'currency',
      currency: currency || DEFAULT_CURRENCY,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getStatusColor = (dateString: string) => {
    const days = Math.ceil(
      (new Date(dateString).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
    );
    if (days <= 3)
      return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800'; // Urgent
    if (days <= 7)
      return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800'; // Warning
    return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800'; // Safe
  };

  const getStatusText = (dateString: string) => {
    const days = Math.ceil(
      (new Date(dateString).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
    );
    if (days <= 3) return t('dashboard.urgent', 'Urgent');
    if (days <= 7) return t('dashboard.upcoming', 'Upcoming');
    return t('dashboard.safe', 'On Track');
  };

  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden flex flex-col h-full">
      <div className="px-6 py-5 border-b border-border flex items-center justify-between flex-shrink-0">
        <h2 className="text-xl font-bold text-foreground">
          {t('dashboard.recentSubscriptions', 'Recent Subscriptions')}
        </h2>
        <Link
          href="/subscriptions"
          className="text-sm font-medium text-primary hover:text-primary/80 whitespace-nowrap flex items-center transition-colors"
        >
          {t('common.viewAll', 'View All')} <ArrowRight className="ml-1 h-4 w-4" />
        </Link>
      </div>
      <div className="p-6 flex-1">
        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="border border-border rounded-xl p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-3 w-12" />
                  </div>
                  <div className="space-y-1">
                    <Skeleton className="h-3 w-16 ml-auto" />
                    <Skeleton className="h-4 w-24 ml-auto" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : subscriptions.length === 0 ? (
          <EmptyState
            title={t('dashboard.noSubscriptions', 'No subscriptions found')}
            description={t(
              'dashboard.addSubscriptionDesc',
              'Add your first subscription to start tracking expenses.'
            )}
            icon={Search}
            className="border-none min-h-[300px]"
          />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="group relative border border-border rounded-xl p-4 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 cursor-pointer bg-card/50 backdrop-blur-sm overflow-hidden"
              >
                {/* Subtle gradient accent on hover */}
                <div
                  className="absolute inset-0 bg-gradient-to-r from-teal-500/5 via-cyan-500/5 to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  aria-hidden="true"
                />
                <div
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-teal-500 via-cyan-500 to-teal-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0 pr-2">
                      <h3 className="font-bold text-foreground truncate" title={sub.name}>
                        {sub.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: sub.category?.color || '#94a3b8' }}
                        />
                        <p className="text-xs text-muted-foreground truncate">
                          {sub.category?.name || t('categories.uncategorized', 'Uncategorized')}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border flex-shrink-0',
                        getStatusColor(sub.nextBillingDate)
                      )}
                    >
                      {getStatusText(sub.nextBillingDate)}
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <div className="text-2xl font-bold text-foreground tracking-tight">
                        {formatCurrency(sub.amount, sub.currency)}
                      </div>
                      <div className="text-xs text-muted-foreground capitalize font-medium">
                        {sub.billingCycle}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
                        {t('dashboard.nextPayment', 'Next Payment')}
                      </div>
                      <div className="text-sm font-semibold text-foreground">
                        {format(new Date(sub.nextBillingDate), 'MMM d, yyyy')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
