'use client';

import type { ReactNode } from 'react';

import { DashboardStatsCards } from '@/components/dashboard/dashboard-stats-cards';
import { CriticalAlerts } from '@/components/dashboard/critical-alerts';
import { NotificationFeed } from '@/components/dashboard/notification-feed';
import { ExpirationCalendar } from '@/components/dashboard/expiration-calendar';
import { ExpirationVolumeChart } from '@/components/dashboard/expiration-volume-chart';
import { SpendingSavings } from '@/components/dashboard/spending-savings';
import { useLocale } from '@/providers/locale-provider';
import { PageHeader } from '@/components/shared/page-header';
import { CategoryChart } from '@/components/dashboard/category-chart';
import { SpendingOverview } from '@/components/dashboard/spending-overview';
import { APP_NAME } from '@/lib/constants';

function DashboardMobileSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="group border-b border-border/70 pb-3 last:border-b-0" open={defaultOpen}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span className="text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="space-y-3 pt-1">{children}</div>
    </details>
  );
}

export function DashboardContent() {
  const { t } = useLocale();

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title={t('common.dashboard')}
        description={t('dashboard.welcomeToDueNoted', `Welcome to ${APP_NAME}.`)}
      />

      {/* Stats Cards */}
      <DashboardStatsCards />

      <CriticalAlerts />

      <div className="space-y-1 sm:hidden">
        <DashboardMobileSection title={t('dashboard.mobileActivity')} defaultOpen>
          <NotificationFeed />
        </DashboardMobileSection>
        <DashboardMobileSection title={t('dashboard.mobileSpending')}>
          <SpendingOverview />
          <CategoryChart />
        </DashboardMobileSection>
        <DashboardMobileSection title={t('dashboard.mobileExpirations')}>
          <ExpirationCalendar />
          <ExpirationVolumeChart />
          <SpendingSavings />
        </DashboardMobileSection>
      </div>

      {/* Main Content Grid - 2 columns */}
      <div className="hidden grid-cols-1 gap-4 sm:grid lg:grid-cols-3 lg:gap-6">
        {/* Left Column - Critical Alerts + Notification Feed */}
        <div className="space-y-4 sm:space-y-6">
          <NotificationFeed />
        </div>

        <div className="space-y-4 sm:space-y-6">
          <SpendingOverview />
          {/* Spending Chart */}
          <CategoryChart />
        </div>

        {/* Right Column - Sidebar widgets */}
        <div className="space-y-4 sm:space-y-6">
          <ExpirationCalendar />
          <ExpirationVolumeChart />
          <SpendingSavings />
        </div>
      </div>
    </div>
  );
}
