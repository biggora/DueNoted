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

export function DashboardContent() {
  const { t } = useLocale();

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={t('common.dashboard')}
        description={t('dashboard.welcomeToDueNoted', 'Welcome to DueNoted.')}
      />

      {/* Stats Cards */}
      <DashboardStatsCards />

      {/* Main Content Grid - 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Critical Alerts + Notification Feed */}
        <div className="lg:col-span-2 space-y-6">
          <CriticalAlerts />
          <NotificationFeed />
          {/* Spending Chart (CategoryChart for now) */}
          <div className="bg-card rounded-2xl shadow-sm border border-border p-6">
            <h2 className="text-xl font-bold text-foreground mb-6">
              {t('dashboard.spendingTrend', 'Spending Trend')}
            </h2>
            {/* Use CategoryChart as a placeholder for now or keep it as is */}
            <CategoryChart />
          </div>
        </div>

        {/* Right Column - Sidebar widgets */}
        <div className="space-y-6">
          <ExpirationCalendar />
          <ExpirationVolumeChart />
          <SpendingSavings />
        </div>
      </div>
    </div>
  );
}
