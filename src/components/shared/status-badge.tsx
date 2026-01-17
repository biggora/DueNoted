import { Badge } from '@/components/ui/badge';
import { UrgencyLevel } from '@/types';
import { getUrgencyLevel, getUrgencyColorClass } from '@/lib/urgency';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status?: UrgencyLevel;
  date?: string | Date;
  daysUntil?: number;
  className?: string;
  label?: string;
}

export function StatusBadge({ status, date, daysUntil, className, label }: StatusBadgeProps) {
  let level: UrgencyLevel = 'normal';

  if (status) {
    level = status;
  } else if (daysUntil !== undefined) {
    level = getUrgencyLevel(daysUntil);
  } else if (date) {
    level = getUrgencyLevel(date);
  }

  const displayLabel = label || level.charAt(0).toUpperCase() + level.slice(1);

  return <Badge className={cn(getUrgencyColorClass(level), className)}>{displayLabel}</Badge>;
}
