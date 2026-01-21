'use client';

import { UpcomingWidget } from '@/components/dashboard/upcoming-widget';
import { CategoryChart } from '@/components/dashboard/category-chart';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { RecentSubscriptions } from '@/components/dashboard/recent-subscriptions';
import { useLocale } from '@/providers/locale-provider';
import Link from 'next/link';
import { Plus, FilePlus, Bell } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';

export function DashboardContent() {
  const { t } = useLocale();

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title={t('common.dashboard')}
        description={t('dashboard.welcome', "Welcome back! Here's your overview.")}
      />

      {/* Stats Cards */}
      <StatsCards />

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-8">
          {/* Upcoming Deadlines */}
          <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
            <div className="px-6 py-5 border-b border-border">
              <h2 className="text-xl font-bold text-foreground">
                {t('dashboard.upcomingDeadlines', 'Upcoming Deadlines')}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {t('dashboard.nextItems', 'Next 5 items requiring attention')}
              </p>
            </div>
            <div className="p-0">
              <UpcomingWidget />
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-2 space-y-8">
          {/* Recent Subscriptions */}
          <RecentSubscriptions />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="space-y-8">
          {/* Quick Actions */}
          <div className="bg-gradient-to-br from-teal-500 to-cyan-400 rounded-2xl p-6 text-white shadow-lg">
            <h3 className="text-xl font-bold mb-2">
              {t('dashboard.quickActions', 'Quick Actions')}
            </h3>
            <p className="text-white/80 text-sm mb-6">
              {t('dashboard.manageSubsDocs', 'Manage your subscriptions and documents')}
            </p>
            <div className="space-y-3">
              <Link
                href="/subscriptions?new=true"
                className="block w-full py-3 bg-white/20 backdrop-blur-sm text-white text-center font-medium rounded-lg hover:bg-white/30 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none transition-colors whitespace-nowrap flex items-center justify-center"
              >
                <Plus className="mr-2 h-5 w-5" />
                {t('dashboard.addSubscription', 'Add Subscription')}
              </Link>
              <Link
                href="/documents?new=true"
                className="block w-full py-3 bg-white/20 backdrop-blur-sm text-white text-center font-medium rounded-lg hover:bg-white/30 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none transition-colors whitespace-nowrap flex items-center justify-center"
              >
                <FilePlus className="mr-2 h-5 w-5" />
                {t('dashboard.addDocument', 'Add Document')}
              </Link>
              <Link
                href="/notifications"
                className="block w-full py-3 bg-white/20 backdrop-blur-sm text-white text-center font-medium rounded-lg hover:bg-white/30 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none transition-colors whitespace-nowrap flex items-center justify-center"
              >
                <Bell className="mr-2 h-5 w-5" />
                {t('dashboard.viewNotifications', 'View Notifications')}
              </Link>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-8">
          {/* Spending Chart (CategoryChart for now) */}
          <div className="bg-card rounded-2xl shadow-sm border border-border p-6">
            <h2 className="text-xl font-bold text-foreground mb-6">
              {t('dashboard.spendingTrend', 'Spending Trend')}
            </h2>
            {/* Use CategoryChart as a placeholder for now or keep it as is */}
            <CategoryChart />
          </div>
        </div>
      </div>
    </div>
  );
}
