'use client';

import { useDashboardStore } from '@/store/use-dashboard-store';
import { useCallback } from 'react';

export {
  type SummaryStats,
  type UpcomingEvent,
  type CategoryStats,
} from '@/store/use-dashboard-store';

export function useDashboard() {
  const stats = useDashboardStore((state) => state.stats);
  const upcomingEvents = useDashboardStore((state) => state.upcomingEvents);
  const categoryStats = useDashboardStore((state) => state.categoryStats);
  const isLoadingStats = useDashboardStore((state) => state.isLoadingStats);
  const isLoadingUpcoming = useDashboardStore((state) => state.isLoadingUpcoming);
  const isLoadingCategoryStats = useDashboardStore((state) => state.isLoadingCategoryStats);
  const error = useDashboardStore((state) => state.error);

  const fetchStats = useDashboardStore((state) => state.fetchStats);
  const fetchUpcomingEvents = useDashboardStore((state) => state.fetchUpcomingEvents);
  const fetchCategoryStats = useDashboardStore((state) => state.fetchCategoryStats);

  const refreshStats = useCallback(async () => {
    return await fetchStats();
  }, [fetchStats]);

  const refreshUpcoming = useCallback(
    async (limit?: number) => {
      return await fetchUpcomingEvents(limit);
    },
    [fetchUpcomingEvents]
  );

  const refreshCategoryStats = useCallback(async () => {
    return await fetchCategoryStats();
  }, [fetchCategoryStats]);

  return {
    stats,
    upcomingEvents,
    categoryStats,
    isLoadingStats,
    isLoadingUpcoming,
    isLoadingCategoryStats,
    error,
    refreshStats,
    refreshUpcoming,
    refreshCategoryStats,
  };
}
