import { create } from 'zustand';
import { clientLogger } from '@/lib/client-logger';

export interface SummaryStats {
  monthlyTotal: number;
  yearlyTotal: number;
  monthlyChange: number;
  yearlyChange: number;
  activeCount: number;
  inactiveCount: number;
  documentCount: number;
  upcomingCount: number;
  actionNeededCount: number;
  expiredDocumentCount?: number;
}

export interface UpcomingEvent {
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

interface DashboardState {
  stats: SummaryStats | null;
  upcomingEvents: UpcomingEvent[];
  categoryStats: CategoryStats[];
  isLoadingStats: boolean;
  isLoadingUpcoming: boolean;
  isLoadingCategoryStats: boolean;
  error: string | null;

  fetchStats: () => Promise<void>;
  fetchUpcomingEvents: (limit?: number) => Promise<void>;
  fetchCategoryStats: () => Promise<void>;
}

export interface CategoryStats {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string | null;
  isSystem: boolean;
  monthlyTotal: number;
  yearlyTotal: number;
  count: number;
  [key: string]: string | number | boolean | null;
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  stats: null,
  upcomingEvents: [],
  categoryStats: [],
  isLoadingStats: false,
  isLoadingUpcoming: false,
  isLoadingCategoryStats: false,
  error: null,

  fetchStats: async () => {
    if (get().isLoadingStats) return;
    set({ isLoadingStats: true, error: null });
    try {
      const response = await fetch('/api/stats/summary');
      const data = await response.json();
      if (data.success) {
        set({ stats: data.data });
      } else {
        set({ error: data.message });
      }
    } catch (err) {
      set({ error: 'Failed to fetch stats' });
      clientLogger.error('Failed to fetch stats', { context: 'useDashboardStore', err });
    } finally {
      set({ isLoadingStats: false });
    }
  },

  fetchUpcomingEvents: async (limit = 10) => {
    if (get().isLoadingUpcoming) return;
    set({ isLoadingUpcoming: true, error: null });
    try {
      const response = await fetch(`/api/stats/upcoming?limit=${limit}`);
      const data = await response.json();
      if (data.success) {
        set({ upcomingEvents: data.data });
      } else {
        set({ error: data.message });
      }
    } catch (err) {
      set({ error: 'Failed to fetch upcoming events' });
      clientLogger.error('Failed to fetch upcoming events', { context: 'useDashboardStore', err });
    } finally {
      set({ isLoadingUpcoming: false });
    }
  },

  fetchCategoryStats: async () => {
    if (get().isLoadingCategoryStats) return;
    set({ isLoadingCategoryStats: true, error: null });
    try {
      const response = await fetch('/api/stats/by-category');
      const data = await response.json();
      if (data.success) {
        set({ categoryStats: data.data });
      } else {
        set({ error: data.message });
      }
    } catch (err) {
      set({ error: 'Failed to fetch category stats' });
      clientLogger.error('Failed to fetch category stats', { context: 'useDashboardStore', err });
    } finally {
      set({ isLoadingCategoryStats: false });
    }
  },
}));
