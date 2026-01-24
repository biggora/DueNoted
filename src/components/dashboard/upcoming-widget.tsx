'use client';

import { useEffect, useState } from 'react';
import { Repeat, FileText, AlertCircle, AlertTriangle } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { cn } from '@/lib/utils';
import { clientLogger } from '@/lib/client-logger';

interface UpcomingEvent {
  id: string;
  type: 'subscription' | 'document';
  name: string;
  targetDate: string;
  daysUntil: number;
  urgency: 'danger' | 'warning' | 'success';
  amount?: number;
  currency?: string;
}

interface ApiResponse {
  success: boolean;
  data: UpcomingEvent[];
}

export function UpcomingWidget() {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLocale();

  useEffect(() => {
    fetch('/api/stats/upcoming')
      .then((res) => res.json())
      .then((data: ApiResponse) => {
        if (data.success) {
          setEvents(data.data);
        }
      })
      .catch((err) =>
        clientLogger.error('Failed to fetch upcoming events', { context: 'UpcomingWidget', err })
      )
      .finally(() => setIsLoading(false));
  }, []);

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'danger':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'warning':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      default:
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    }
  };

  const getUrgencyLabel = (daysUntil: number) => {
    if (daysUntil < 0) return t('dashboard.overdue', 'Overdue');
    if (daysUntil === 0) return t('dashboard.today', 'Today');
    if (daysUntil === 1) return t('dashboard.tomorrow', 'Tomorrow');
    if (daysUntil <= 7) return t('dashboard.thisWeek', 'This Week');
    return t('dashboard.upcoming', 'Upcoming');
  };

  const getUrgencyIcon = (urgency: string, type: string) => {
    if (urgency === 'danger') return AlertCircle;
    if (urgency === 'warning') return AlertTriangle;
    return type === 'subscription' ? Repeat : FileText;
  };

  if (isLoading) {
    return (
      <div className="space-y-2 p-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-3 p-2.5">
            <Skeleton className="w-9 h-9 rounded-lg" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <EmptyState
        title={t('dashboard.noUpcomingEvents', 'No upcoming events')}
        description={t('dashboard.allCaughtUp', "You're all caught up!")}
        icon={Repeat}
        className="border-none min-h-[200px]"
      />
    );
  }

  return (
    <div className="space-y-1 p-4">
      {events.map((item, index) => {
        const Icon = getUrgencyIcon(item.urgency, item.type);

        return (
          <div
            key={index}
            className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-all duration-200 cursor-pointer"
          >
            <div
              className={cn(
                'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105',
                item.urgency === 'danger'
                  ? 'bg-red-100 dark:bg-red-900/30'
                  : item.urgency === 'warning'
                    ? 'bg-amber-100 dark:bg-amber-900/30'
                    : 'bg-green-100 dark:bg-green-900/30'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4',
                  item.urgency === 'danger'
                    ? 'text-red-600 dark:text-red-400'
                    : item.urgency === 'warning'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-green-600 dark:text-green-400'
                )}
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <h3 className="font-semibold text-foreground truncate text-sm">{item.name}</h3>
                <span
                  className={cn(
                    'px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full flex-shrink-0',
                    getUrgencyColor(item.urgency)
                  )}
                >
                  {getUrgencyLabel(item.daysUntil)}
                </span>
              </div>

              <p className="text-xs text-muted-foreground truncate">
                {item.type === 'subscription'
                  ? `${item.currency || '$'}${item.amount?.toFixed(2)} • ${t('common.subscription', 'Subscription')}`
                  : t('dashboard.documentExpiring', 'Document Expiring')}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
