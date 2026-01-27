'use client';

import { useEffect, useMemo } from 'react';
import { BarChart } from 'lucide-react';
import ContentBlock from '@/components/ui/content-block';
import { useLocale } from '@/providers/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { addDays, isWithinInterval } from 'date-fns';
import { useDashboard } from '@/hooks/use-dashboard';

interface WeekData {
  label: string;
  count: number;
  maxCount: number;
}

export function ExpirationVolumeChart() {
  const { upcomingEvents: events, isLoadingUpcoming: isLoading, refreshUpcoming } = useDashboard();
  const { t } = useLocale();

  useEffect(() => {
    refreshUpcoming(50);
  }, [refreshUpcoming]);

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
        label: t('dashboard.weekNum', { num: i + 1 }, `Week ${i + 1}`),
        count,
        maxCount: 0,
      });
    }

    // Calculate max for scaling
    const maxCount = Math.max(...weeks.map((w) => w.count), 1);
    weeks.forEach((w) => (w.maxCount = maxCount));

    return weeks;
  }, [events, t]);

  if (isLoading) {
    return (
      <ContentBlock
        title={t('dashboard.expirationVolume', '30-Day Expiration Volume')}
        icon={<BarChart className="h-5 w-5" />}
      >
        <div className="flex items-end gap-4 h-32">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <Skeleton className="w-full h-16 rounded-t-lg" />
              <Skeleton className="w-12 h-3" />
            </div>
          ))}
        </div>
      </ContentBlock>
    );
  }

  const maxBarHeight = 100; // pixels

  return (
    <ContentBlock
      title={t('dashboard.expirationVolume', '30-Day Expiration Volume')}
      icon={<BarChart className="h-5 w-5" />}
    >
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
    </ContentBlock>
  );
}
