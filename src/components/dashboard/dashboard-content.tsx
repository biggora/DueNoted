'use client';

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

export function DashboardContent() {
  const { t } = useLocale();

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <PageHeader
        title={t('common.dashboard')}
        description={t('dashboard.welcomeToDueNoted', `Welcome to ${APP_NAME}.`)}
      />

      {/* Stats Cards */}
      <DashboardStatsCards />

      <CriticalAlerts />

      {/* Main Content Grid - 2 columns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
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
