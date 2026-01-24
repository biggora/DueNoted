/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSubscriptions } from './use-subscriptions';
import { useSubscriptionStore } from '@/store/use-subscription-store';

// Mock the store
vi.mock('@/store/use-subscription-store', () => ({
  useSubscriptionStore: vi.fn((selector) => {
    const mockState = {
      subscriptions: [{ id: '1', name: 'Netflix', amount: 15.99, currency: 'USD' }],
      stats: {
        totalAmount: 100,
        activeCount: 5,
        inactiveCount: 2,
      },
      isLoading: false,
      pagination: { total: 7, page: 1, totalPages: 1 },
      fetchSubscriptions: vi.fn(),
      fetchStats: vi.fn(),
      createSubscription: vi.fn(),
      updateSubscription: vi.fn(),
      deleteSubscription: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useSubscriptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return subscriptions from store', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.subscriptions).toEqual([
      { id: '1', name: 'Netflix', amount: 15.99, currency: 'USD' },
    ]);
  });

  it('should return stats from store', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.stats).toEqual({
      totalAmount: 100,
      activeCount: 5,
      inactiveCount: 2,
    });
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return pagination info as individual properties', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.total).toBe(7);
    expect(result.current.page).toBe(1);
    expect(result.current.totalPages).toBe(1);
  });

  it('should provide refresh function', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.refresh).toBeDefined();
    expect(typeof result.current.refresh).toBe('function');
  });

  it('should provide fetchStats function', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.fetchStats).toBeDefined();
    expect(typeof result.current.fetchStats).toBe('function');
  });

  it('should provide createSubscription function', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.createSubscription).toBeDefined();
    expect(typeof result.current.createSubscription).toBe('function');
  });

  it('should provide updateSubscription function', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.updateSubscription).toBeDefined();
    expect(typeof result.current.updateSubscription).toBe('function');
  });

  it('should provide deleteSubscription function', () => {
    const { result } = renderHook(() => useSubscriptions());

    expect(result.current.deleteSubscription).toBeDefined();
    expect(typeof result.current.deleteSubscription).toBe('function');
  });

  it('should call fetchSubscriptions when refresh is invoked with params', async () => {
    const mockFetchSubscriptions = vi.fn().mockResolvedValue(undefined);
    (
      useSubscriptionStore as unknown as {
        mockImplementation: (cb: (selector: any) => any) => void;
      }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          subscriptions: [],
          stats: {},
          isLoading: false,
          pagination: { total: 0, page: 1, totalPages: 0 },
          fetchSubscriptions: mockFetchSubscriptions,
          fetchStats: vi.fn(),
          createSubscription: vi.fn(),
          updateSubscription: vi.fn(),
          deleteSubscription: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useSubscriptions());
    await result.current.refresh({ page: 2, limit: 20 });

    expect(mockFetchSubscriptions).toHaveBeenCalledWith({ page: 2, limit: 20 });
  });

  it('should call fetchSubscriptions without params when not provided', async () => {
    const mockFetchSubscriptions = vi.fn().mockResolvedValue(undefined);
    (
      useSubscriptionStore as unknown as {
        mockImplementation: (cb: (selector: any) => any) => void;
      }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          subscriptions: [],
          stats: {},
          isLoading: false,
          pagination: { total: 0, page: 1, totalPages: 0 },
          fetchSubscriptions: mockFetchSubscriptions,
          fetchStats: vi.fn(),
          createSubscription: vi.fn(),
          updateSubscription: vi.fn(),
          deleteSubscription: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useSubscriptions());
    await result.current.refresh();

    // The function is called with undefined, not no arguments
    expect(mockFetchSubscriptions).toHaveBeenCalledWith(undefined);
  });
});
