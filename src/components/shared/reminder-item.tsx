'use client';

import { Reminder } from '@/hooks/use-reminders';
import { cn } from '@/lib/utils';
import { Calendar, Clock, MoreVertical, Pencil, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format, isPast, isToday } from 'date-fns';
import { useLocale } from '@/providers/locale-provider';

interface ReminderItemProps {
  reminder: Reminder;
  onToggle: (id: string, status: boolean) => void;
  onEdit: (reminder: Reminder) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_COLORS = {
  low: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  medium: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

export function ReminderItem({ reminder, onToggle, onEdit, onDelete }: ReminderItemProps) {
  const { t } = useLocale();
  const isOverdue =
    isPast(new Date(reminder.dueDate)) &&
    !isToday(new Date(reminder.dueDate)) &&
    !reminder.isCompleted;
  const isDueToday = isToday(new Date(reminder.dueDate)) && !reminder.isCompleted;

  return (
    <div
      className={cn(
        'group flex items-center justify-between p-4 bg-card border rounded-xl transition-all hover:shadow-sm',
        reminder.isCompleted && 'opacity-60 grayscale-[0.5]'
      )}
    >
      <div className="flex items-center gap-4 flex-1">
        <button
          onClick={() => onToggle(reminder.id, reminder.isCompleted)}
          className="text-muted-foreground hover:text-primary transition-colors shrink-0"
        >
          {reminder.isCompleted ? (
            <CheckCircle2 className="text-green-500" size={24} />
          ) : (
            <Circle size={24} />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <h4
            className={cn(
              'font-semibold text-base line-clamp-1',
              reminder.isCompleted && 'line-through text-muted-foreground'
            )}
          >
            {reminder.title}
          </h4>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-muted-foreground">
            <div
              className={cn(
                'flex items-center gap-1',
                isOverdue && 'text-red-500 font-medium',
                isDueToday && 'text-orange-500 font-medium'
              )}
            >
              <Calendar size={12} />
              <span>{format(new Date(reminder.dueDate), 'MMM d, yyyy')}</span>
            </div>

            <div
              className={cn(
                'px-2 py-0.5 rounded-full capitalize font-medium',
                PRIORITY_COLORS[reminder.priority]
              )}
            >
              {reminder.priority}
            </div>

            {reminder.entityType !== 'manual' && (
              <div className="flex items-center gap-1 bg-muted px-2 py-0.5 rounded-full capitalize">
                <Clock size={12} />
                <span>
                  {t('common.auto')}: {t(`common.${reminder.entityType}`, reminder.entityType)}
                </span>
              </div>
            )}
          </div>
          {reminder.description && (
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2 italic">
              {reminder.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(reminder)}>
          <Pencil size={16} />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreVertical size={16} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => onDelete(reminder.id)}
              className="text-red-600 focus:text-red-600 focus:bg-red-50"
            >
              <Trash2 size={14} className="mr-2" /> {t('actions.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
