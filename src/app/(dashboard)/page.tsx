'use client';
import { UpcomingWidget } from '@/components/dashboard/upcoming-widget';
import { SpendingWidget } from '@/components/dashboard/spending-widget';
import { QuickAddWidget } from '@/components/dashboard/quick-add-widget';
import { CategoryChart } from '@/components/dashboard/category-chart';
import { useLocale } from '@/providers/locale-provider';

export default function DashboardPage() {
  const { t } = useLocale();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('common.dashboard')}</h1>
        <p className="text-muted-foreground">{t('dashboard.welcome', 'Welcome to NoteMe.')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <UpcomingWidget />
        </div>
        <div>
          <SpendingWidget />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <QuickAddWidget />
        </div>
        <div className="md:col-span-2">
          <CategoryChart />
        </div>
      </div>
    </div>
  );
}
