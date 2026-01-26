'use client';

import { useSubscriptionStore } from '@/store/use-subscription-store';
import { useCallback } from 'react';

export { type Subscription, type SubscriptionStats } from '@/types';

export function useSubscriptions() {
  const subscriptions = useSubscriptionStore((state) => state.subscriptions);
  const stats = useSubscriptionStore((state) => state.stats);
  const isLoading = useSubscriptionStore((state) => state.isLoading);
  const pagination = useSubscriptionStore((state) => state.pagination);
  const fetchSubscriptions = useSubscriptionStore((state) => state.fetchSubscriptions);
  const fetchStats = useSubscriptionStore((state) => state.fetchStats);
  const createSubscription = useSubscriptionStore((state) => state.createSubscription);
  const updateSubscription = useSubscriptionStore((state) => state.updateSubscription);
  const deleteSubscription = useSubscriptionStore((state) => state.deleteSubscription);
  const archiveSubscription = useSubscriptionStore((state) => state.archiveSubscription);
  const restoreSubscription = useSubscriptionStore((state) => state.restoreSubscription);
  const markAsPaid = useSubscriptionStore((state) => state.markAsPaid);

  const refresh = useCallback(
    async (params?: Parameters<typeof fetchSubscriptions>[0]) => await fetchSubscriptions(params),
    [fetchSubscriptions]
  );

  return {
    subscriptions,
    stats,
    isLoading,
    total: pagination.total,
    page: pagination.page,
    totalPages: pagination.totalPages,
    refresh,
    fetchStats,
    createSubscription,
    updateSubscription,
    deleteSubscription,
    archiveSubscription,
    restoreSubscription,
    markAsPaid,
  };
}
