'use client';

import { useEffect, useState, useMemo } from 'react';
import { useLocale } from '@/providers/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { addDays, isWithinInterval } from 'date-fns';
import { clientLogger } from '@/lib/client-logger';

interface UpcomingEvent {
  id: string;
  type: 'subscription' | 'document';
  name: string;
  targetDate: string;
  daysUntil: number;
  urgency: 'danger' | 'warning' | 'success';
}

interface ApiResponse {
  success: boolean;
  data: UpcomingEvent[];
}

interface WeekData {
  label: string;
  count: number;
  maxCount: number;
}

export function ExpirationVolumeChart() {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLocale();

  useEffect(() => {
    fetch('/api/stats/upcoming?limit=50')
      .then((res) => res.json())
      .then((data: ApiResponse) => {
        if (data.success) {
          setEvents(data.data);
        }
      })
      .catch((err) =>
        clientLogger.error('Failed to fetch upcoming events', {
          context: 'ExpirationVolumeChart',
          err,
        })
      )
      .finally(() => setIsLoading(false));
  }, []);

  // Calculate weekly volumes
  const weeklyData = useMemo(() => {
    const today = new Date();
    const weeks: WeekData[] = [];

    for (let i = 0; i < 4; i++) {
      const weekStart = addDays(today, i * 7);
      const weekEnd = addDays(weekStart, 6);

      const count = events.filter((event) => {
        const eventDate = new Date(event.targetDate);
        return isWithinInterval(eventDate, { start: weekStart, end: weekEnd });
      }).length;

      weeks.push({
        label: `Week ${i + 1}`,
        count,
        maxCount: 0,
      });
    }

    // Calculate max for scaling
    const maxCount = Math.max(...weeks.map((w) => w.count), 1);
    weeks.forEach((w) => (w.maxCount = maxCount));

    return weeks;
  }, [events]);

  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border p-5">
        <Skeleton className="w-48 h-6 mb-4" />
        <div className="flex items-end gap-4 h-32">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <Skeleton className="w-full h-16 rounded-t-lg" />
              <Skeleton className="w-12 h-3" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const maxBarHeight = 100; // pixels

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h3 className="text-lg font-bold text-foreground mb-4">
        {t('dashboard.expirationVolume', '30-Day Expiration Volume')}
      </h3>

      {/* Y-axis labels and chart */}
      <div className="flex items-end gap-2">
        {/* Y-axis */}
        <div className="flex flex-col justify-between h-[100px] text-right pr-2">
          <span className="text-xs text-muted-foreground">
            {Math.ceil(weeklyData[0]?.maxCount || 12)}
          </span>
          <span className="text-xs text-muted-foreground">
            {Math.ceil((weeklyData[0]?.maxCount || 12) / 2)}
          </span>
          <span className="text-xs text-muted-foreground">0</span>
        </div>

        {/* Bars */}
        <div className="flex-1 flex items-end gap-3">
          {weeklyData.map((week, index) => {
            const height =
              week.maxCount > 0
                ? Math.max((week.count / week.maxCount) * maxBarHeight, week.count > 0 ? 8 : 0)
                : 0;

            return (
              <div key={index} className="flex-1 flex flex-col items-center gap-2">
                <div className="relative w-full flex flex-col items-center">
                  {/* Value label */}
                  {week.count > 0 && (
                    <span className="text-xs font-semibold text-foreground mb-1">{week.count}</span>
                  )}
                  {/* Bar */}
                  <div
                    className={cn(
                      'w-full rounded-t-lg transition-all',
                      index === 2 ? 'bg-teal-500' : 'bg-teal-500/60'
                    )}
                    style={{ height: `${height}px`, minHeight: week.count > 0 ? '8px' : '0px' }}
                  />
                </div>
                {/* Week label */}
                <span className="text-xs text-muted-foreground">{week.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
