import { Badge } from '@/components/ui/badge';
import { UrgencyLevel } from '@/types';
import { getUrgencyLevel, getUrgencyColorClass } from '@/lib/urgency';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';

interface StatusBadgeProps {
  status?: UrgencyLevel;
  date?: string | Date;
  daysUntil?: number;
  className?: string;
  label?: string;
}

export function StatusBadge({ status, date, daysUntil, className, label }: StatusBadgeProps) {
  const { t } = useLocale();
  let level: UrgencyLevel = 'normal';

  if (status) {
    level = status;
  } else if (daysUntil !== undefined) {
    level = getUrgencyLevel(daysUntil);
  } else if (date) {
    level = getUrgencyLevel(date);
  }

  const displayLabel = label || t(`urgency.${level}`, level);

  return (
    <Badge
      className={cn('rounded-full px-3 py-1 font-medium', getUrgencyColorClass(level), className)}
    >
      {displayLabel}
    </Badge>
  );
}
