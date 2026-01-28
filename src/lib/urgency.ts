import { differenceInDays, startOfDay } from 'date-fns';
import { BillingCycle } from '@/config';

export type UrgencyLevel = 'expired' | 'urgent' | 'warning' | 'normal';

/**
 * Normalizes input to number of days until the event
 */
export function getDaysUntil(input: string | Date | number): number {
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

/**
 * Entity-specific urgency logic
 */
export const UrgencyRules = {
  subscription: (days: number, billingCycle?: BillingCycle): UrgencyLevel => {
    if (days < 0) return 'expired';

    switch (billingCycle) {
      case 'daily':
        return 'urgent'; // Red always
      case 'weekly':
        if (days < 1) return 'urgent';
        if (days < 2) return 'warning';
        break;
      case 'monthly':
        if (days < 3) return 'urgent';
        if (days < 5) return 'warning';
        break;
      case 'quarterly':
        if (days < 5) return 'urgent';
        if (days < 10) return 'warning';
        break;
      case 'semiannual':
        if (days < 6) return 'urgent';
        if (days < 12) return 'warning';
        break;
      case 'yearly':
        if (days < 7) return 'urgent';
        if (days < 14) return 'warning';
        break;
    }
    return 'normal';
  },

  document: (days: number): UrgencyLevel => {
    if (days < 0) return 'expired';
    if (days < 10) return 'urgent';
    if (days < 30) return 'warning';
    return 'normal';
  },

  reminder: (days: number): UrgencyLevel => {
    if (days < 0) return 'expired';
    if (days < 3) return 'urgent';
    if (days < 5) return 'warning';
    return 'normal';
  },
};

export function getUrgencyColorClass(level: UrgencyLevel): string {
  switch (level) {
    case 'expired':
      return 'bg-destructive text-destructive-foreground';
    case 'urgent':
      return 'bg-destructive text-destructive-foreground'; // RED
    case 'warning':
      return 'bg-yellow-500 text-white'; // YELLOW
    case 'normal':
      return 'bg-green-500 text-white shadow-sm'; // GREEN
    default:
      return 'bg-secondary text-secondary-foreground';
  }
}
