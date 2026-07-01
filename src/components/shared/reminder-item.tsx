'use client';

import { Reminder } from '@/hooks/use-reminders';
import { cn } from '@/lib/utils';
import { Calendar, Clock, MoreVertical, Pencil, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { format, differenceInDays, startOfDay } from 'date-fns';
import { useLocale } from '@/providers/locale-provider';
import { UrgencyRules } from '@/lib/urgency';

interface ReminderItemProps {
  reminder: Reminder;
  onToggle: (id: string, status: boolean) => void;
  onEdit: (reminder: Reminder) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_BADGE_VARIANTS = {
  low: 'secondary' as const,
  medium: 'outline' as const,
  high: 'destructive' as const,
};

export function ReminderItem({ reminder, onToggle, onEdit, onDelete }: ReminderItemProps) {
  const { t, dateFnsLocale } = useLocale();
  const toggleLabel = reminder.isCompleted
    ? t('reminders.markIncomplete', 'Mark as incomplete')
    : t('reminders.markComplete', 'Mark as complete');
  const editLabel = t('actions.edit', 'Edit');
  const moreLabel = t('actions.more', 'More actions');
  const daysUntil = differenceInDays(
    startOfDay(new Date(reminder.dueDate)),
    startOfDay(new Date())
  );
  const urgency = UrgencyRules.reminder(daysUntil);

  const urgencyColorClass =
    urgency === 'expired' || urgency === 'urgent'
      ? 'text-destructive font-medium'
      : urgency === 'warning'
        ? 'text-yellow-600 font-medium'
        : '';

  return (
    <div
      className={cn(
        'glass-card group flex items-center justify-between p-4',
        reminder.isCompleted && 'opacity-60 grayscale-[0.5]'
      )}
    >
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <button
          onClick={() => onToggle(reminder.id, reminder.isCompleted)}
          className="-ml-2 flex size-11 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-200 hover:text-primary md:size-10"
          aria-label={toggleLabel}
          title={toggleLabel}
        >
          {reminder.isCompleted ? (
            <CheckCircle2 className="text-success" size={24} />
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
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-1.5 text-xs text-muted-foreground">
            <div
              className={cn(
                'flex items-center gap-1.5',
                !reminder.isCompleted && urgencyColorClass
              )}
            >
              <Calendar size={12} />
              <span>
                {format(new Date(reminder.dueDate), 'MMM d, yyyy', { locale: dateFnsLocale })}
              </span>
            </div>

            <Badge
              variant={PRIORITY_BADGE_VARIANTS[reminder.priority]}
              className="text-xs capitalize"
            >
              {t(`reminders.priorities.${reminder.priority}`, reminder.priority)}
            </Badge>

            {reminder.entityType !== 'manual' && (
              <div className="flex items-center gap-1 bg-muted/50 px-2 py-0.5 rounded-full capitalize">
                <Clock size={12} />
                <span>
                  {t('common.auto')}: {t(`common.${reminder.entityType}`, reminder.entityType)}
                </span>
              </div>
            )}
          </div>
          {reminder.description && (
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
              {reminder.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 ml-4 shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 md:size-10 text-muted-foreground hover:text-foreground"
              aria-label={moreLabel}
              title={moreLabel}
            >
              <MoreVertical size={16} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(reminder)}>
              <Pencil size={14} className="mr-2" /> {editLabel}
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(reminder.id)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 size={14} className="mr-2" /> {t('actions.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
