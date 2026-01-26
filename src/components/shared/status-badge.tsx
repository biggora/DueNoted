import { Badge } from '@/components/ui/badge';
import { UrgencyLevel } from '@/types';
import { getUrgencyLevel, getUrgencyColorClass, UrgencyRules, getDaysUntil } from '@/lib/urgency';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import { BillingCycle } from '@/config';

interface StatusBadgeProps {
  status?: UrgencyLevel;
  date?: string | Date;
  daysUntil?: number;
  className?: string;
  label?: string;
  type?: 'subscription' | 'document' | 'reminder';
  billingCycle?: BillingCycle;
}

export function StatusBadge({
  status,
  date,
  daysUntil,
  className,
  label,
  type,
  billingCycle,
}: StatusBadgeProps) {
  const { t } = useLocale();
  let level: UrgencyLevel = 'normal';

  if (status) {
    level = status;
  } else {
    const days = daysUntil !== undefined ? daysUntil : date ? getDaysUntil(date) : 0;

    if (type && UrgencyRules[type]) {
      // Use specialized rules
      if (type === 'subscription') {
        level = UrgencyRules.subscription(days, billingCycle);
      } else if (type === 'document') {
        level = UrgencyRules.document(days);
      } else if (type === 'reminder') {
        level = UrgencyRules.reminder(days);
      }
    } else {
      level = getUrgencyLevel(days);
    }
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
