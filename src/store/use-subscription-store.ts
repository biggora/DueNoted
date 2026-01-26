import { create } from 'zustand';
import { Subscription, SubscriptionStats } from '@/types';
import { ITEMS_PER_PAGE, NEXT_BILLING_DATE } from '@/lib/constants';
import { toast } from 'sonner';
import { clientLogger } from '@/lib/client-logger';

interface SubscriptionFilters {
  search?: string;
  categoryId?: string;
  status?: string;
  archived?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface SubscriptionState {
  // State
  subscriptions: Subscription[];
  stats: SubscriptionStats | null;
  isLoading: boolean;
  pagination: {
    total: number;
    page: number;
    totalPages: number;
    limit: number;
  };
  filters: SubscriptionFilters;

  // Actions
  fetchSubscriptions: (
    params?: { page?: number; limit?: number } & SubscriptionFilters
  ) => Promise<void>;
  fetchStats: () => Promise<void>;
  createSubscription: (payload: Partial<Subscription>) => Promise<Subscription | null>;
  updateSubscription: (id: string, payload: Partial<Subscription>) => Promise<Subscription | null>;
  markAsPaid: (id: string) => Promise<boolean>;
  deleteSubscription: (id: string) => Promise<boolean>;
  archiveSubscription: (id: string) => Promise<boolean>;
  restoreSubscription: (id: string) => Promise<boolean>;
  setFilters: (filters: Partial<SubscriptionFilters>) => void;
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  subscriptions: [],
  stats: null,
  isLoading: false,
  pagination: {
    total: 0,
    page: 1,
    totalPages: 1,
    limit: ITEMS_PER_PAGE,
  },
  filters: {
    sortBy: NEXT_BILLING_DATE,
    sortOrder: 'asc',
  },

  setFilters: (newFilters) => {
    set((state) => ({ filters: { ...state.filters, ...newFilters } }));
    // Trigger refetch when filters change?
    // Usually components trigger fetch when filters change,
    // but we can also do it here if we want strictly store-driven.
    // For now keeping it simple: just update state.
  },

  fetchSubscriptions: async (params = {}) => {
    set({ isLoading: true });

    // Merge current filters with passed params
    const currentFilters = get().filters;
    const page = params.page || get().pagination.page;
    const limit = params.limit || get().pagination.limit; // params.limit might not exist in signature but robust to have

    const filters = {
      ...currentFilters,
      ...params,
    };

    try {
      const query = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        search: filters.search || '',
        sortBy: filters.sortBy || NEXT_BILLING_DATE,
        sortOrder: filters.sortOrder || 'asc',
      });

      if (filters.categoryId) query.append('categoryId', filters.categoryId);
      if (filters.status) query.append('status', filters.status);
      if (filters.archived) query.append('archived', filters.archived);

      const response = await fetch(`/api/subscriptions?${query.toString()}`);
      const data = await response.json();

      if (data.success) {
        set({
          subscriptions: data.data,
          pagination: {
            total: data.pagination.total,
            page: data.pagination.page,
            totalPages: data.pagination.pages,
            limit: limit,
          },
          // Update filters in state if they changed
          filters: { ...filters },
        });
      }
    } catch (err) {
      clientLogger.error('Failed to load subscriptions', { context: 'useSubscriptionStore', err });
      toast.error('Failed to load subscriptions');
    } finally {
      set({ isLoading: false });
    }
  },

  fetchStats: async () => {
    try {
      const response = await fetch('/api/stats/summary');
      const data = await response.json();
      if (data.success) {
        set({ stats: data.data });
      }
    } catch (err) {
      clientLogger.error('Failed to fetch stats', { context: 'useSubscriptionStore', err });
    }
  },

  createSubscription: async (payload) => {
    try {
      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription added');
        // Refresh data
        await Promise.all([
          get().fetchSubscriptions({ page: 1 }), // Reset to page 1 on create
          get().fetchStats(),
        ]);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to add subscription');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to create subscription', { context: 'useSubscriptionStore', err });
      return null;
    }
  },

  updateSubscription: async (id, payload) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription updated');
        // Refresh data
        await Promise.all([get().fetchSubscriptions(), get().fetchStats()]);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update subscription');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update subscription', { context: 'useSubscriptionStore', err });
      return null;
    }
  },

  markAsPaid: async (id) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}/paid`, {
        method: 'PATCH',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription marked as paid');
        // Refresh data
        await Promise.all([get().fetchSubscriptions(), get().fetchStats()]);
        return true;
      } else {
        toast.error(data.message || 'Failed to mark as paid');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to mark subscription as paid', {
        context: 'useSubscriptionStore',
        err,
      });
      return false;
    }
  },

  deleteSubscription: async (id) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription deleted');
        // Refresh data
        await Promise.all([get().fetchSubscriptions(), get().fetchStats()]);
        return true;
      } else {
        toast.error(data.message || 'Failed to delete subscription');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to delete subscription', { context: 'useSubscriptionStore', err });
      return false;
    }
  },

  archiveSubscription: async (id) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}/archive`, {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription archived');
        // Refresh data
        await Promise.all([get().fetchSubscriptions(), get().fetchStats()]);
        return true;
      } else {
        toast.error(data.message || 'Failed to archive subscription');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to archive subscription', {
        context: 'useSubscriptionStore',
        err,
      });
      return false;
    }
  },

  restoreSubscription: async (id) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}/archive`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription restored');
        // Refresh data
        await Promise.all([get().fetchSubscriptions(), get().fetchStats()]);
        return true;
      } else {
        toast.error(data.message || 'Failed to restore subscription');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to restore subscription', {
        context: 'useSubscriptionStore',
        err,
      });
      return false;
    }
  },
}));
