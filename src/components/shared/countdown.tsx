import { differenceInDays, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface CountdownProps {
  date: string | Date;
  className?: string;
  prefix?: string;
  suffix?: string;
}

export function Countdown({ date, className, prefix = '', suffix = 'days' }: CountdownProps) {
  const targetDate = typeof date === 'string' ? parseISO(date) : date;
  const days = differenceInDays(targetDate, new Date());

  // Logic for display:
  // If days < 0 -> "Expired X days ago" or just negative number?
  // If days == 0 -> "Today"
  // If days == 1 -> "Tomorrow"

  let text = '';
  if (days < 0) {
    text = `${Math.abs(days)} days ago`;
  } else if (days === 0) {
    text = 'Today';
  } else if (days === 1) {
    text = 'Tomorrow';
  } else {
    text = `${days} ${suffix}`;
  }

  return (
    <span className={cn('font-medium', className)}>
      {prefix && days > 1 ? `${prefix} ` : ''}
      {text}
    </span>
  );
}
