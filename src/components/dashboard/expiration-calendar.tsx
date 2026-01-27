'use client';

import { useEffect, useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import ContentBlock from '@/components/ui/content-block';
import { useLocale } from '@/providers/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  isToday,
  addDays,
} from 'date-fns';
import { ru, enUS } from 'date-fns/locale';
import { useDashboard } from '@/hooks/use-dashboard';

export function ExpirationCalendar() {
  const { upcomingEvents: events, isLoadingUpcoming: isLoading, refreshUpcoming } = useDashboard();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { t, locale } = useLocale();
  const dateFnsLocale = locale === 'ru' ? ru : enUS;

  useEffect(() => {
    refreshUpcoming(20);
  }, [refreshUpcoming]);

  // Create a map of dates with events
  const eventDates = useMemo(() => {
    const map = new Map<string, { count: number; urgency: 'danger' | 'warning' | 'success' }>();
    events.forEach((event) => {
      const dateKey = format(new Date(event.targetDate), 'yyyy-MM-dd');
      const existing = map.get(dateKey);
      if (existing) {
        existing.count++;
        // Keep the most urgent status
        if (event.urgency === 'danger' || existing.urgency !== 'danger') {
          existing.urgency = event.urgency;
        }
      } else {
        map.set(dateKey, { count: 1, urgency: event.urgency });
      }
    });
    return map;
  }, [events]);

  // Generate calendar days
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentMonth]);

  const weekDays = useMemo(() => {
    const baseDate = startOfWeek(new Date(), { locale: dateFnsLocale });
    return Array.from({ length: 7 }).map((_, i) =>
      format(addDays(baseDate, i), 'eeeeee', { locale: dateFnsLocale })
    );
  }, [dateFnsLocale]);

  const goToPreviousMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const goToNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  if (isLoading) {
    return (
      <ContentBlock
        title={t('dashboard.expirationOutlook', 'Expiration Outlook')}
        icon={<Calendar className="h-5 w-5" />}
      >
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 42 }).map((_, i) => (
            <Skeleton key={i} className="w-8 h-8 rounded-full" />
          ))}
        </div>
      </ContentBlock>
    );
  }

  return (
    <ContentBlock
      title={t('dashboard.expirationOutlook', 'Expiration Outlook')}
      icon={<Calendar className="h-5 w-5" />}
      headerRight={
        <div className="flex items-center gap-2">
          <button
            onClick={goToPreviousMonth}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <span className="text-sm font-semibold text-foreground capitalize">
            {format(currentMonth, 'MMMM yyyy', { locale: dateFnsLocale })}
          </span>
          <button
            onClick={goToNextMonth}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      }
    >
      {/* Week day headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {weekDays.map((day) => (
          <div key={day} className="text-center text-xs font-medium text-muted-foreground py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((day, index) => {
          const dateKey = format(day, 'yyyy-MM-dd');
          const eventData = eventDates.get(dateKey);
          const inCurrentMonth = isSameMonth(day, currentMonth);
          const isCurrentDay = isToday(day);

          let bgClass = '';
          let textClass = inCurrentMonth ? 'text-foreground' : 'text-muted-foreground/50';

          if (eventData) {
            if (eventData.urgency === 'danger') {
              bgClass = 'bg-red-500 text-white';
              textClass = 'text-white';
            } else if (eventData.urgency === 'warning') {
              bgClass = 'bg-yellow-500 text-black';
              textClass = 'text-black';
            } else {
              bgClass = 'bg-blue-500 text-white';
              textClass = 'text-white';
            }
          } else if (isCurrentDay) {
            bgClass = 'bg-teal-500 text-white';
            textClass = 'text-white';
          }

          return (
            <div
              key={index}
              className={cn(
                'relative w-8 h-8 flex items-center justify-center text-sm rounded-full transition-colors',
                bgClass,
                !bgClass && 'hover:bg-muted',
                textClass
              )}
            >
              {format(day, 'd')}
            </div>
          );
        })}
      </div>
    </ContentBlock>
  );
}
