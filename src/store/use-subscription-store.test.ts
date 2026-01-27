import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useSubscriptionStore } from './use-subscription-store';
import { toast } from 'sonner';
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

  it('should create subscription successfully', async () => {
    const newSub = { id: '2', name: 'Spotify' } as Subscription;
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: newSub }),
    });

    const result = await useSubscriptionStore
      .getState()
      .createSubscription({ name: 'Spotify' } as Partial<Subscription>);

    expect(result).toEqual(newSub);
    expect(toast.success).toHaveBeenCalledWith('Subscription added');
  });

  it('should update subscription successfully', async () => {
    const updatedSub = { id: '1', name: 'Netflix Premium' } as Subscription;
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: updatedSub }),
    });

    const result = await useSubscriptionStore
      .getState()
      .updateSubscription('1', { name: 'Netflix Premium' } as Partial<Subscription>);

    expect(result).toEqual(updatedSub);
    expect(toast.success).toHaveBeenCalledWith('Subscription updated');
  });

  it('should mark as paid successfully', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useSubscriptionStore.getState().markAsPaid('1');

    expect(success).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('Subscription marked as paid');
  });

  it('should delete subscription successfully', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useSubscriptionStore.getState().deleteSubscription('1');

    expect(success).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('Subscription deleted');
  });

  it('should archive subscription successfully', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useSubscriptionStore.getState().archiveSubscription('1');

    expect(success).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('Subscription archived');
  });

  it('should restore subscription successfully', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useSubscriptionStore.getState().restoreSubscription('1');

    expect(success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/subscriptions/1/archive',
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('should handle fetch subscriptions failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    await useSubscriptionStore.getState().fetchSubscriptions();
    expect(toast.error).toHaveBeenCalledWith('Failed to load subscriptions');
  });

  it('should handle create subscription failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    const result = await useSubscriptionStore.getState().createSubscription({ name: 'X' });
    expect(result).toBeNull();
  });

  it('should handle update subscription failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    const result = await useSubscriptionStore.getState().updateSubscription('1', {});
    expect(result).toBeNull();
  });

  it('should handle delete subscription failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    const success = await useSubscriptionStore.getState().deleteSubscription('1');
    expect(success).toBe(false);
  });

  it('should handle archive subscription failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    const success = await useSubscriptionStore.getState().archiveSubscription('1');
    expect(success).toBe(false);
  });

  it('should handle restore subscription failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    const success = await useSubscriptionStore.getState().restoreSubscription('1');
    expect(success).toBe(false);
  });

  it('should handle mark as paid failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    const success = await useSubscriptionStore.getState().markAsPaid('1');
    expect(success).toBe(false);
  });
});
