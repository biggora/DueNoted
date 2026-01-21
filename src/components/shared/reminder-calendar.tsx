'use client';

import { useState, useMemo } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronLeft, ChevronRight, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { format, isSameDay, isToday, isBefore, startOfDay } from 'date-fns';
import { useLocale } from '@/providers/locale-provider';
import { cn } from '@/lib/utils';
import type { Reminder } from '@/hooks/use-reminders';

interface ReminderCalendarProps {
  reminders: Reminder[];
  onToggle: (id: string, currentStatus: boolean) => void;
  onEdit: (reminder: Reminder) => void;
  onDelete?: (id: string) => void;
}

const PRIORITY_BADGE_VARIANTS = {
  low: 'secondary' as const,
  medium: 'outline' as const,
  high: 'destructive' as const,
};

export function ReminderCalendar({ reminders, onToggle, onEdit }: ReminderCalendarProps) {
  const { t, locale } = useLocale();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  // Group reminders by date
  const remindersByDate = useMemo(() => {
    const map = new Map<string, Reminder[]>();
    reminders.forEach((reminder) => {
      const dateKey = format(new Date(reminder.dueDate), 'yyyy-MM-dd');
      const existing = map.get(dateKey) || [];
      map.set(dateKey, [...existing, reminder]);
    });
    return map;
  }, [reminders]);

  // Get reminders for selected date
  const selectedDateReminders = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return remindersByDate.get(dateKey) || [];
  }, [selectedDate, remindersByDate]);

  // Custom day rendering with reminder indicators
  const modifiers = useMemo(() => {
    const hasReminders: Date[] = [];
    const hasOverdue: Date[] = [];
    const hasCompleted: Date[] = [];

    remindersByDate.forEach((dateReminders, dateKey) => {
      const date = new Date(dateKey);
      hasReminders.push(date);

      const hasOverdueItem = dateReminders.some(
        (r) => !r.isCompleted && isBefore(new Date(r.dueDate), startOfDay(new Date()))
      );
      const hasCompletedItem = dateReminders.some((r) => r.isCompleted);

      if (hasOverdueItem) hasOverdue.push(date);
      if (hasCompletedItem) hasCompleted.push(date);
    });

    return { hasReminders, hasOverdue, hasCompleted };
  }, [remindersByDate]);

  const getDateStatus = (date: Date) => {
    const dateKey = format(date, 'yyyy-MM-dd');
    const dateReminders = remindersByDate.get(dateKey) || [];

    if (dateReminders.length === 0) return null;

    const pending = dateReminders.filter((r) => !r.isCompleted);
    const completed = dateReminders.filter((r) => r.isCompleted);
    const overdue = pending.filter((r) => isBefore(new Date(r.dueDate), startOfDay(new Date())));

    return {
      total: dateReminders.length,
      pending: pending.length,
      completed: completed.length,
      overdue: overdue.length,
    };
  };

  const formatDate = (date: Date) => {
    return format(date, 'PPP', {
      locale: locale === 'ru' ? undefined : undefined,
    });
  };

  return (
    <div className="grid lg:grid-cols-[1fr_350px] gap-6">
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">
            {format(currentMonth, 'MMMM yyyy', {
              locale: locale === 'ru' ? undefined : undefined,
            })}
          </h3>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => {
                const prev = new Date(currentMonth);
                prev.setMonth(prev.getMonth() - 1);
                setCurrentMonth(prev);
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => {
                setCurrentMonth(new Date());
                setSelectedDate(new Date());
              }}
            >
              {t('reminders.calendar.today', 'Today')}
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => {
                const next = new Date(currentMonth);
                next.setMonth(next.getMonth() + 1);
                setCurrentMonth(next);
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={setSelectedDate}
          month={currentMonth}
          onMonthChange={setCurrentMonth}
          modifiers={modifiers}
          className="w-full"
          classNames={{
            months: 'w-full',
            month: 'w-full',
            table: 'w-full',
            head_row: 'flex w-full',
            head_cell: 'flex-1 text-center text-muted-foreground font-normal text-sm',
            row: 'flex w-full mt-1',
            cell: 'flex-1 aspect-square relative p-0',
            day: 'h-full w-full p-0 font-normal aria-selected:opacity-100 rounded-md hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground',
          }}
          components={{
            DayButton: ({ day, modifiers: dayModifiers, ...props }) => {
              const status = getDateStatus(day.date);
              const isSelected = selectedDate && isSameDay(day.date, selectedDate);
              const isTodayDate = isToday(day.date);

              return (
                <button
                  {...props}
                  className={cn(
                    'h-full w-full flex flex-col items-center justify-start p-1 rounded-md transition-colors',
                    'hover:bg-accent hover:text-accent-foreground',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected &&
                      'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                    isTodayDate && !isSelected && 'bg-accent text-accent-foreground',
                    dayModifiers.outside && 'text-muted-foreground opacity-50'
                  )}
                >
                  <span className="text-sm">{format(day.date, 'd')}</span>
                  {status && status.total > 0 && (
                    <div className="flex gap-0.5 mt-1 flex-wrap justify-center">
                      {status.overdue > 0 && (
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      )}
                      {status.pending - status.overdue > 0 && (
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                      {status.completed > 0 && (
                        <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                      )}
                    </div>
                  )}
                </button>
              );
            },
          }}
        />

        <div className="mt-4 pt-4 border-t flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span>{t('reminders.calendar.overdue', 'Overdue')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-amber-500" />
            <span>{t('reminders.calendar.pending', 'Pending')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span>{t('reminders.calendar.completed', 'Completed')}</span>
          </div>
        </div>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="mb-4">
            <h3 className="font-semibold">
              {selectedDate && isToday(selectedDate)
                ? t('reminders.calendar.todaysReminders', "Today's Reminders")
                : selectedDate
                  ? formatDate(selectedDate)
                  : t('reminders.calendar.selectDate', 'Select a date')}
            </h3>
            {selectedDate && selectedDateReminders.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {selectedDateReminders.length}{' '}
                {selectedDateReminders.length === 1
                  ? t('reminders.calendar.reminder', 'reminder')
                  : t('reminders.calendar.reminders', 'reminders')}
              </p>
            )}
          </div>

          <ScrollArea className="h-[400px] pr-4">
            {selectedDateReminders.length > 0 ? (
              <div className="space-y-3">
                {selectedDateReminders.map((reminder) => {
                  const isOverdue =
                    !reminder.isCompleted &&
                    isBefore(new Date(reminder.dueDate), startOfDay(new Date()));

                  return (
                    <div
                      key={reminder.id}
                      className={cn(
                        'p-3 rounded-lg border cursor-pointer transition-colors hover:bg-accent/50',
                        reminder.isCompleted && 'opacity-60'
                      )}
                      onClick={() => onEdit(reminder)}
                    >
                      <div className="flex items-start gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggle(reminder.id, reminder.isCompleted);
                          }}
                          className="mt-0.5 flex-shrink-0"
                        >
                          {reminder.isCompleted ? (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          ) : isOverdue ? (
                            <AlertCircle className="h-5 w-5 text-red-500" />
                          ) : (
                            <Clock className="h-5 w-5 text-muted-foreground" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                'font-medium text-sm truncate',
                                reminder.isCompleted && 'line-through'
                              )}
                            >
                              {reminder.title}
                            </span>
                            <Badge
                              variant={PRIORITY_BADGE_VARIANTS[reminder.priority]}
                              className="text-xs"
                            >
                              {t(`reminders.priorities.${reminder.priority}`, reminder.priority)}
                            </Badge>
                          </div>
                          {reminder.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {reminder.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(reminder.dueDate), 'h:mm a')}
                            </span>
                            {isOverdue && (
                              <Badge variant="destructive" className="text-xs">
                                {t('urgency.expired', 'Overdue')}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-12">
                <Clock className="h-12 w-12 mb-3 opacity-40" />
                <p className="text-sm text-center">
                  {t('reminders.calendar.noReminders', 'No reminders for this date')}
                </p>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
