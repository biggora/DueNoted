import { differenceInDays, startOfDay } from 'date-fns';

export type UrgencyLevel = 'expired' | 'urgent' | 'warning' | 'normal';

/**
 * Normalizes input to number of days until the event
 */
function getDaysUntil(input: string | Date | number): number {
  if (typeof input === 'number') return input;
  const targetDate = typeof input === 'string' ? new Date(input) : input;
  const today = startOfDay(new Date());
  return differenceInDays(startOfDay(targetDate), today);
}

export function getUrgencyLevel(input: string | Date | number): UrgencyLevel {
  const days = getDaysUntil(input);

  if (days < 0) return 'expired';
  if (days <= 7) return 'urgent';
  if (days <= 30) return 'warning';
  return 'normal';
}

export function getUrgencyColorClass(level: UrgencyLevel): string {
  switch (level) {
    case 'expired':
      return 'bg-destructive text-destructive-foreground';
    case 'urgent':
      return 'bg-destructive text-destructive-foreground'; // RED per PRD
    case 'warning':
      return 'bg-yellow-500 text-white'; // YELLOW per PRD
    case 'normal':
      return 'bg-green-500 text-white'; // GREEN per PRD
    default:
      return 'bg-secondary text-secondary-foreground';
  }
}
