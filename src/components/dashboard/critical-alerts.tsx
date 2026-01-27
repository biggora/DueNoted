'use client';

import { useEffect } from 'react';
import { AlertTriangle, FileText, CreditCard } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { getCurrencySymbol } from '@/config/currency';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useDashboard } from '@/hooks/use-dashboard';
import ContentBlock from '@/components/ui/content-block';
import { EmptyState } from '@/components/shared/empty-state';

type AlertType = 'urgent' | 'warning' | 'overdue';

interface AlertCardProps {
  type: AlertType;
  title: string;
  description: string;
  badge: string;
  icon: React.ElementType;
  href: string;
}

function AlertCard({ type, title, description, badge, icon: Icon, href }: AlertCardProps) {
  const colorConfig = {
    urgent: {
      border: 'border-red-500/50',
      bg: 'bg-red-500/5',
      iconBg: 'bg-red-100 dark:bg-red-900/30',
      iconColor: 'text-red-600 dark:text-red-400',
      badgeBg: 'bg-red-500',
      badgeText: 'text-white',
    },
    warning: {
      border: 'border-yellow-500/50',
      bg: 'bg-yellow-500/5',
      iconBg: 'bg-yellow-100 dark:bg-yellow-900/30',
      iconColor: 'text-yellow-600 dark:text-yellow-400',
      badgeBg: 'bg-yellow-500',
      badgeText: 'text-black',
    },
    overdue: {
      border: 'border-red-500/50',
      bg: 'bg-red-500/5',
      iconBg: 'bg-red-100 dark:bg-red-900/30',
      iconColor: 'text-red-600 dark:text-red-400',
      badgeBg: 'bg-red-500',
      badgeText: 'text-white',
    },
  };

  const config = colorConfig[type];

  return (
    <Link href={href} className="block">
      <div
        className={cn(
          'relative rounded-xl border-2 p-5 transition-all hover:shadow-md cursor-pointer',
          config.border,
          config.bg
        )}
      >
        <span
          className={cn(
            'absolute top-3 right-3 px-2.5 py-1 text-xs font-bold rounded-full',
            config.badgeBg,
            config.badgeText
          )}
        >
          {badge}
        </span>
        <div
          className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center mb-4',
            config.iconBg
          )}
        >
          <Icon className={cn('h-5 w-5', config.iconColor)} />
        </div>
        <h3 className="font-bold text-foreground text-lg mb-1">{title}</h3>
        <p className="text-sm text-muted-foreground line-clamp-2">{description}</p>
      </div>
    </Link>
  );
}

export function CriticalAlerts() {
  const { upcomingEvents: events, isLoadingUpcoming: isLoading, refreshUpcoming } = useDashboard();
  const { t } = useLocale();

  useEffect(() => {
    refreshUpcoming();
  }, [refreshUpcoming]);

  if (isLoading) {
    return (
      <ContentBlock
        title={t('dashboard.criticalAlerts', 'Critical Alerts')}
        icon={<AlertTriangle className="h-5 w-5" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card rounded-xl border border-border p-5">
              <Skeleton className="w-10 h-10 rounded-lg mb-4" />
              <Skeleton className="w-24 h-6 mb-2" />
              <Skeleton className="w-full h-4" />
            </div>
          ))}
        </div>
      </ContentBlock>
    );
  }

  // Filter and categorize alerts
  const urgentItems = events.filter((e) => e.urgency === 'danger' && e.daysUntil >= 0);
  const warningItems = events.filter((e) => e.urgency === 'warning' && e.daysUntil >= 0);
  const overdueItems = events.filter((e) => e.daysUntil < 0);

  const alerts: AlertCardProps[] = [];

  // Add up to 3 alerts
  if (urgentItems.length > 0) {
    const item = urgentItems[0];
    alerts.push({
      type: 'urgent',
      title: t('dashboard.urgent', 'Urgent'),
      description: `${item.name} ${item.daysUntil === 0 ? t('dashboard.expiresToday', 'Expires Today') : t('dashboard.expiresTomorrow', 'Expires Tomorrow')}. ${t('dashboard.actionRequired', 'Action Required.')}`,
      badge: t('dashboard.urgent', 'Urgent'),
      icon: AlertTriangle,
      href: item.type === 'subscription' ? `/subscriptions/${item.id}` : `/documents/${item.id}`,
    });
  }

  if (warningItems.length > 0 && alerts.length < 3) {
    const item = warningItems[0];
    const isSubscription = item.type === 'subscription';
    alerts.push({
      type: 'warning',
      title: isSubscription
        ? t('dashboard.subscriptionRenewing', 'Subscription Renewing')
        : t('dashboard.documentExpiring', 'Document Expiring'),
      description: isSubscription
        ? `${item.name} ${getCurrencySymbol(item.currency)}${Number(item.amount ?? 0).toFixed(2)} ${t('dashboard.onDate', 'on')} ${new Date(item.targetDate).toLocaleDateString()}`
        : `${item.name} ${t('dashboard.expiresIn', 'expires in')} ${item.daysUntil} ${t('dashboard.days', 'days')}`,
      badge: t('dashboard.warning', 'Warning'),
      icon: isSubscription ? CreditCard : FileText,
      href: isSubscription ? `/subscriptions/${item.id}` : `/documents/${item.id}`,
    });
  }

  if (overdueItems.length > 0 && alerts.length < 3) {
    const item = overdueItems[0];
    alerts.push({
      type: 'overdue',
      title:
        item.type === 'subscription'
          ? t('dashboard.subscriptionOverdue', 'Subscription Overdue')
          : t('dashboard.documentOverdue', 'Document Overdue'),
      description: `${item.name}. ${t('dashboard.expiredAgo', 'Expired')} ${Math.abs(item.daysUntil)} ${t('dashboard.daysAgo', 'days ago')}.`,
      badge: t('dashboard.overdue', 'Overdue'),
      icon: item.type === 'subscription' ? CreditCard : FileText,
      href: item.type === 'subscription' ? `/subscriptions/${item.id}` : `/documents/${item.id}`,
    });
  }

  // Fill remaining slots with other warning items
  while (
    alerts.length < 3 &&
    warningItems.length > alerts.filter((a) => a.type === 'warning').length
  ) {
    const usedWarnings = alerts.filter((a) => a.type === 'warning').length;
    const item = warningItems[usedWarnings];
    if (!item) break;

    const isSubscription = item.type === 'subscription';
    alerts.push({
      type: 'warning',
      title: isSubscription
        ? t('dashboard.subscriptionRenewing', 'Subscription Renewing')
        : t('dashboard.documentExpiring', 'Document Expiring'),
      description: isSubscription
        ? `${item.name} ${getCurrencySymbol(item.currency)}${Number(item.amount ?? 0).toFixed(2)} ${t('dashboard.onDate', 'on')} ${new Date(item.targetDate).toLocaleDateString()}`
        : `${item.name} ${t('dashboard.expiresIn', 'expires in')} ${item.daysUntil} ${t('dashboard.days', 'days')}`,
      badge: t('dashboard.warning', 'Warning'),
      icon: isSubscription ? CreditCard : FileText,
      href: isSubscription ? `/subscriptions/${item.id}` : `/documents/${item.id}`,
    });
  }

  if (alerts.length === 0) {
    return (
      <ContentBlock
        title={t('dashboard.criticalAlerts', 'Critical Alerts')}
        icon={<AlertTriangle className="h-5 w-5" />}
      >
        <EmptyState
          title={t('dashboard.noCriticalAlerts', 'No critical alerts')}
          description={t(
            'dashboard.noCriticalAlertsDesc',
            'Everything looks good. No renewals or expirations need immediate attention.'
          )}
          icon={AlertTriangle}
          compact
          className="border-none shadow-none"
        />
      </ContentBlock>
    );
  }

  return (
    <ContentBlock
      title={t('dashboard.criticalAlerts', 'Critical Alerts')}
      icon={<AlertTriangle className="h-5 w-5" />}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {alerts.map((alert, index) => (
          <AlertCard key={index} {...alert} />
        ))}
      </div>
    </ContentBlock>
  );
}
