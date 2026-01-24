/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDashboard } from './use-dashboard';
import { useDashboardStore } from '@/store/use-dashboard-store';

// Mock the store
vi.mock('@/store/use-dashboard-store', () => ({
  useDashboardStore: vi.fn((selector) => {
    const mockState = {
      stats: {
        totalSubscriptions: 10,
        activeSubscriptions: 8,
        totalDocuments: 25,
        upcomingReminders: 5,
      },
      upcomingEvents: [{ id: '1', title: 'Test Event', date: new Date() }],
      categoryStats: [{ categoryId: '1', categoryName: 'Test', count: 5 }],
      isLoadingStats: false,
      isLoadingUpcoming: false,
      isLoadingCategoryStats: false,
      error: null,
      fetchStats: vi.fn(),
      fetchUpcomingEvents: vi.fn(),
      fetchCategoryStats: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return stats from store', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.stats).toEqual({
      totalSubscriptions: 10,
      activeSubscriptions: 8,
      totalDocuments: 25,
      upcomingReminders: 5,
    });
  });

  it('should return upcoming events from store', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.upcomingEvents).toEqual([
      { id: '1', title: 'Test Event', date: expect.any(Date) },
    ]);
  });

  it('should return category stats from store', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.categoryStats).toEqual([
      { categoryId: '1', categoryName: 'Test', count: 5 },
    ]);
  });

  it('should return loading states', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.isLoadingStats).toBe(false);
    expect(result.current.isLoadingUpcoming).toBe(false);
    expect(result.current.isLoadingCategoryStats).toBe(false);
  });

  it('should return error state', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.error).toBeNull();
  });

  it('should provide refreshStats function', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.refreshStats).toBeDefined();
    expect(typeof result.current.refreshStats).toBe('function');
  });

  it('should provide refreshUpcoming function', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.refreshUpcoming).toBeDefined();
    expect(typeof result.current.refreshUpcoming).toBe('function');
  });

  it('should provide refreshCategoryStats function', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.refreshCategoryStats).toBeDefined();
    expect(typeof result.current.refreshCategoryStats).toBe('function');
  });

  it('should call fetchStats when refreshStats is invoked', async () => {
    const mockFetchStats = vi.fn().mockResolvedValue(undefined);
    (
      useDashboardStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          stats: {},
          upcomingEvents: [],
          categoryStats: [],
          isLoadingStats: false,
          isLoadingUpcoming: false,
          isLoadingCategoryStats: false,
          error: null,
          fetchStats: mockFetchStats,
          fetchUpcomingEvents: vi.fn(),
          fetchCategoryStats: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useDashboard());
    await result.current.refreshStats();

    expect(mockFetchStats).toHaveBeenCalled();
  });

  it('should call fetchUpcomingEvents when refreshUpcoming is invoked with limit', async () => {
    const mockFetchUpcoming = vi.fn().mockResolvedValue(undefined);
    (
      useDashboardStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          stats: {},
          upcomingEvents: [],
          categoryStats: [],
          isLoadingStats: false,
          isLoadingUpcoming: false,
          isLoadingCategoryStats: false,
          error: null,
          fetchStats: vi.fn(),
          fetchUpcomingEvents: mockFetchUpcoming,
          fetchCategoryStats: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useDashboard());
    await result.current.refreshUpcoming(10);

    expect(mockFetchUpcoming).toHaveBeenCalledWith(10);
  });

  it('should call fetchCategoryStats when refreshCategoryStats is invoked', async () => {
    const mockFetchCategoryStats = vi.fn().mockResolvedValue(undefined);
    (
      useDashboardStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          stats: {},
          upcomingEvents: [],
          categoryStats: [],
          isLoadingStats: false,
          isLoadingUpcoming: false,
          isLoadingCategoryStats: false,
          error: null,
          fetchStats: vi.fn(),
          fetchUpcomingEvents: vi.fn(),
          fetchCategoryStats: mockFetchCategoryStats,
        });
      }
    });

    const { result } = renderHook(() => useDashboard());
    await result.current.refreshCategoryStats();

    expect(mockFetchCategoryStats).toHaveBeenCalled();
  });
});
