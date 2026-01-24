import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useSubscriptionStore } from './use-subscription-store';
import { Subscription, SubscriptionStats } from '@/types';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useSubscriptionStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSubscriptionStore.setState({
      subscriptions: [],
      stats: null,
      isLoading: false,
      pagination: {
        total: 0,
        page: 1,
        totalPages: 1,
        limit: 10,
      },
      filters: {
        sortBy: 'nextBillingDate',
        sortOrder: 'asc',
      },
    });
  });

  it('should have initial state', () => {
    const state = useSubscriptionStore.getState();
    expect(state.subscriptions).toEqual([]);
    expect(state.isLoading).toBe(false);
  });

  it('should set filters correctly', () => {
    useSubscriptionStore.getState().setFilters({ search: 'netflix' });
    expect(useSubscriptionStore.getState().filters.search).toBe('netflix');
  });

  it('should fetch subscriptions successfully', async () => {
    const mockSubs = [{ id: '1', name: 'Netflix' }] as Subscription[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: mockSubs,
        pagination: { total: 1, page: 1, pages: 1 },
      }),
    });

    await useSubscriptionStore.getState().fetchSubscriptions({ search: 'netflix' });

    expect(useSubscriptionStore.getState().subscriptions).toEqual(mockSubs);
    expect(useSubscriptionStore.getState().isLoading).toBe(false);
    expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('search=netflix'));
  });

  it('should fetch stats successfully', async () => {
    const mockStats = { monthlyTotal: 100 } as unknown as SubscriptionStats;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockStats }),
    });

    await useSubscriptionStore.getState().fetchStats();

    expect(useSubscriptionStore.getState().stats).toEqual(mockStats);
  });
});
