'use client';

import { useEffect, useState } from 'react';
import { Repeat, FileText, Clock } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';

interface UpcomingEvent {
  id: string;
  type: 'subscription' | 'document';
  name: string;
  targetDate: string;
  daysUntil: number;
  urgency: 'danger' | 'warning' | 'success';
  amount?: number;
  currency?: string;
  category?: {
    id: string;
    name: string;
    color: string;
  };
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
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'danger':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'warning':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'success':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getUrgencyLabel = (daysUntil: number) => {
    if (daysUntil < 0)
      return `${Math.abs(daysUntil)} ${t('settings.days', 'days')} ${t('dashboard.overdue', 'overdue')}`;
    if (daysUntil === 0) return t('dashboard.dueToday', 'Due today');
    // Note: t('dashboard.daysLeft') usually implies "days left", ensuring space is handled.
    // If the key value is "days left", we need a space before it.
    return `${daysUntil} ${t('dashboard.daysLeft', 'days left')}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-4 p-6">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex items-start gap-4 pb-4 border-b border-border last:border-0 last:pb-0"
          >
            <Skeleton className="w-12 h-12 rounded-xl flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-muted-foreground">
        <Clock className="h-8 w-8 mb-2 opacity-50" />
        <p>{t('dashboard.noUpcomingEvents', 'No upcoming events')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      {events.map((item, index) => (
        <div
          key={index}
          className="flex items-start gap-4 pb-4 border-b border-border last:border-0 last:pb-0 hover:bg-muted/30 -mx-6 px-6 transition-colors duration-200 cursor-pointer group"
        >
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
              item.urgency === 'danger'
                ? 'bg-red-100 dark:bg-red-900/30'
                : item.urgency === 'warning'
                  ? 'bg-amber-100 dark:bg-amber-900/30'
                  : 'bg-green-100 dark:bg-green-900/30'
            }`}
          >
            {item.type === 'subscription' ? (
              <Repeat
                className={`h-5 w-5 ${
                  item.urgency === 'danger'
                    ? 'text-red-600 dark:text-red-400'
                    : item.urgency === 'warning'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-green-600 dark:text-green-400'
                }`}
              />
            ) : (
              <FileText
                className={`h-5 w-5 ${
                  item.urgency === 'danger'
                    ? 'text-red-600 dark:text-red-400'
                    : item.urgency === 'warning'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-green-600 dark:text-green-400'
                }`}
              />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-foreground mb-1 truncate">{item.name}</h3>
            <p className="text-sm text-muted-foreground mb-2">
              {item.type === 'subscription'
                ? `${item.currency || '$'}${item.amount?.toFixed(2)} payment`
                : 'Document expiring'}
            </p>
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-1 text-xs font-bold rounded-full ${getUrgencyColor(item.urgency)}`}
              >
                {getUrgencyLabel(item.daysUntil)}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
