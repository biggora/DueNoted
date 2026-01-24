'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { BillingCycle } from '@/config';
import { NEXT_BILLING_DATE, ITEMS_PER_PAGE } from '@/lib/constants';
import { clientLogger } from '@/lib/client-logger';

export interface Subscription {
  id: string;
  name: string;
  description?: string;
  amount: number;
  currency: string;
  billingCycle: BillingCycle;
  startDate: string;
  nextBillingDate: string;
  isActive: boolean;
  url?: string;
  notes?: string;
  categoryId?: string | null;
  reminderLeadTime?: number | null;
  reminderRepeat?: string | null;
  category?: {
    id: string;
    name: string;
    color: string;
    icon?: string;
    isSystem?: boolean;
  };
}

export interface SubscriptionStats {
  monthlyTotal: number;
  yearlyTotal: number;
  activeCount: number;
  inactiveCount: number;
}

export function useSubscriptions() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [stats, setStats] = useState<SubscriptionStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchSubscriptions = useCallback(
    async (
      params: {
        page?: number;
        limit?: number;
        search?: string;
        categoryId?: string;
        status?: string;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
      } = {}
    ) => {
      setIsLoading(true);
      try {
        const query = new URLSearchParams({
          page: (params.page || 1).toString(),
          limit: (params.limit || ITEMS_PER_PAGE).toString(),
          search: params.search || '',
          sortBy: params.sortBy || NEXT_BILLING_DATE,
          sortOrder: params.sortOrder || 'asc',
        });

        if (params.categoryId) query.append('categoryId', params.categoryId);
        if (params.status) query.append('status', params.status);

        const response = await fetch(`/api/subscriptions?${query.toString()}`);
        const data = await response.json();

        if (data.success) {
          setSubscriptions(data.data);
          setTotal(data.pagination.total);
          setPage(data.pagination.page);
          setTotalPages(data.pagination.pages);
        }
      } catch (err) {
        clientLogger.error('Failed to load subscriptions', { context: 'useSubscriptions', err });
        toast.error('Failed to load subscriptions');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch('/api/stats/summary');
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (err) {
      clientLogger.error('Failed to fetch stats', { context: 'useSubscriptions', err });
    }
  }, []);

  const createSubscription = async (payload: Partial<Subscription>) => {
    try {
      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription added');
        await Promise.all([fetchSubscriptions({ page }), fetchStats()]);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to add subscription');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update subscription', { context: 'useSubscriptions', err });
      return null;
    }
  };

  const updateSubscription = async (id: string, payload: Partial<Subscription>) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription updated');
        await Promise.all([fetchSubscriptions({ page }), fetchStats()]);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update subscription');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update subscription', { context: 'useSubscriptions', err });
      return null;
    }
  };

  const deleteSubscription = async (id: string) => {
    try {
      const response = await fetch(`/api/subscriptions/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Subscription deleted');
        await Promise.all([fetchSubscriptions({ page }), fetchStats()]);
        return true;
      } else {
        toast.error(data.message || 'Failed to delete subscription');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to delete subscription', { context: 'useSubscriptions', err });
      return false;
    }
  };

  useEffect(() => {
    fetchSubscriptions();
    fetchStats();
  }, [fetchSubscriptions, fetchStats]);

  return {
    subscriptions,
    stats,
    isLoading,
    total,
    page,
    totalPages,
    refresh: fetchSubscriptions,
    fetchStats,
    createSubscription,
    updateSubscription,
    deleteSubscription,
  };
}
