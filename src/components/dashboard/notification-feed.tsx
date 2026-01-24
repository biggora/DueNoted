'use client';

import { useEffect, useState, useMemo } from 'react';
import { CreditCard, FileText, Globe, Shield, Bell, type LucideIcon } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { format, isToday, isTomorrow } from 'date-fns';
import Link from 'next/link';
import { EmptyState } from '@/components/shared/empty-state';
import { clientLogger } from '@/lib/client-logger';

interface UpcomingEvent {
  id: string;
  type: 'subscription' | 'document';
  name: string;
  targetDate: string;
  daysUntil: number;
  urgency: 'danger' | 'warning' | 'success';
  amount?: number;
  currency?: string;
  category?: {
    id: string;
    name: string;
    color: string;
  };
}

interface ApiResponse {
  success: boolean;
  data: UpcomingEvent[];
}

type BadgeType = 'info' | 'warning' | 'urgent';

interface FeedItemProps {
  event: UpcomingEvent;
  showDate: boolean;
  dateLabel: string;
  dateSubLabel: string;
  Icon: LucideIcon;
  iconColor: string;
}

function getBadgeType(event: UpcomingEvent): BadgeType {
  if (event.daysUntil < 0) return 'urgent';
  if (event.urgency === 'danger') return 'urgent';
  if (event.urgency === 'warning') return 'warning';
  return 'info';
}

function getBadgeConfig(type: BadgeType) {
  switch (type) {
    case 'urgent':
      return {
        bg: 'bg-red-500',
        text: 'text-white',
        label: 'Urgent',
      };
    case 'warning':
      return {
        bg: 'bg-yellow-500',
        text: 'text-black',
        label: 'Warning',
      };
    default:
      return {
        bg: 'bg-blue-500',
        text: 'text-white',
        label: 'Info',
      };
  }
}

function getEventIcon(event: UpcomingEvent): LucideIcon {
  if (event.type === 'subscription') {
    const name = event.name.toLowerCase();
    if (
      name.includes('spotify') ||
      name.includes('music') ||
      name.includes('netflix') ||
      name.includes('streaming')
    ) {
      return Globe;
    }
    if (name.includes('insurance') || name.includes('security')) {
      return Shield;
    }
    return CreditCard;
  }
  return FileText;
}

function getIconColor(event: UpcomingEvent): string {
  if (event.type === 'subscription') {
    return event.category?.color || '#14b8a6';
  }
  if (event.daysUntil < 0) return '#ef4444';
  if (event.urgency === 'danger') return '#ef4444';
  if (event.urgency === 'warning') return '#f59e0b';
  return '#3b82f6';
}

function FeedItem({ event, showDate, dateLabel, dateSubLabel, Icon, iconColor }: FeedItemProps) {
  const { t } = useLocale();
  const badgeType = getBadgeType(event);
  const badgeConfig = getBadgeConfig(badgeType);

  const isOverdue = event.daysUntil < 0;
  const href =
    event.type === 'subscription' ? `/subscriptions/${event.id}` : `/documents/${event.id}`;

  const description =
    event.type === 'subscription'
      ? `${event.name} (${event.currency || '$'}${event.amount?.toFixed(2)}, ${t('dashboard.monthly', 'Monthly')})`
      : event.name;

  return (
    <div className="flex items-start gap-4 py-3">
      {/* Date column */}
      <div className="w-20 flex-shrink-0 text-right">
        {showDate && (
          <>
            <div
              className={cn(
                'text-sm font-semibold',
                isOverdue ? 'text-red-500' : 'text-foreground'
              )}
            >
              {dateLabel}
            </div>
            <div className="text-xs text-muted-foreground">{dateSubLabel}</div>
          </>
        )}
      </div>

      {/* Indicator dot */}
      <div className="relative flex-shrink-0">
        <div
          className={cn(
            'w-2.5 h-2.5 rounded-full mt-1.5',
            isOverdue ? 'bg-red-500' : badgeType === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
          )}
        />
      </div>

      {/* Content */}
      <Link href={href} className="flex-1 min-w-0 group">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${iconColor}20` }}
          >
            <Icon className="h-4 w-4" style={{ color: iconColor }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
              {description}
            </p>
            <p className="text-xs text-muted-foreground">
              {isOverdue
                ? t('dashboard.overdue', 'Overdue')
                : format(new Date(event.targetDate), 'EEEE, MMM d')}
            </p>
          </div>
          <span
            className={cn(
              'px-2.5 py-1 text-xs font-bold rounded-full flex-shrink-0',
              badgeConfig.bg,
              badgeConfig.text
            )}
          >
            {t(`dashboard.${badgeConfig.label.toLowerCase()}`, badgeConfig.label)}
          </span>
        </div>
      </Link>
    </div>
  );
}

export function NotificationFeed() {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLocale();

  useEffect(() => {
    fetch('/api/stats/upcoming?limit=10')
      .then((res) => res.json())
      .then((data: ApiResponse) => {
        if (data.success) {
          setEvents(data.data);
        }
      })
      .catch((err) =>
        clientLogger.error('Failed to fetch upcoming events', { context: 'NotificationFeed', err })
      )
      .finally(() => setIsLoading(false));
  }, []);

  // Memoize event data with computed properties
  const eventsWithProps = useMemo(() => {
    return events.map((event) => ({
      event,
      Icon: getEventIcon(event),
      iconColor: getIconColor(event),
    }));
  }, [events]);

  const getDateLabel = (dateStr: string, daysUntil: number) => {
    const date = new Date(dateStr);
    if (daysUntil < 0) {
      return t('dashboard.overdue', 'Overdue');
    }
    if (isToday(date)) {
      return t('dashboard.today', 'Today');
    }
    if (isTomorrow(date)) {
      return t('dashboard.tomorrow', 'Tomorrow');
    }
    return format(date, 'MMM d');
  };

  const getDateSubLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    return format(date, 'MMM d');
  };

  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="px-6 py-5 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            {t('dashboard.notificationFeed', 'Notification Feed')}
          </h2>
        </div>
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-start gap-4">
              <Skeleton className="w-20 h-8" />
              <Skeleton className="w-2.5 h-2.5 rounded-full" />
              <div className="flex-1 flex items-center gap-3">
                <Skeleton className="w-9 h-9 rounded-lg" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="w-48 h-4" />
                  <Skeleton className="w-24 h-3" />
                </div>
                <Skeleton className="w-16 h-6 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  let lastDateLabel = '';

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="px-6 py-5 border-b border-border">
        <h2 className="text-xl font-bold text-foreground">
          {t('dashboard.notificationFeed', 'Notification Feed')}
        </h2>
      </div>
      <div className="px-6 py-2 divide-y divide-border">
        {eventsWithProps.length === 0 ? (
          <EmptyState
            title={t('dashboard.noUpcomingEvents', 'No upcoming events')}
            description={t(
              'dashboard.noUpcomingEventsDesc',
              'You have no upcoming payments or expirations in the next 30 days.'
            )}
            icon={Bell}
            compact
            className="border-none shadow-none"
          />
        ) : (
          eventsWithProps.map(({ event, Icon, iconColor }) => {
            const dateLabel = getDateLabel(event.targetDate, event.daysUntil);
            const showDate = dateLabel !== lastDateLabel;
            lastDateLabel = dateLabel;

            return (
              <FeedItem
                key={`${event.type}-${event.id}`}
                event={event}
                showDate={showDate}
                dateLabel={dateLabel}
                dateSubLabel={getDateSubLabel(event.targetDate)}
                Icon={Icon}
                iconColor={iconColor}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
