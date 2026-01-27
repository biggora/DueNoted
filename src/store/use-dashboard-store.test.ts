import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import {
  useDashboardStore,
  SummaryStats,
  UpcomingEvent,
  CategoryStats,
} from './use-dashboard-store';

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useDashboardStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useDashboardStore.setState({
      stats: null,
      upcomingEvents: [],
      categoryStats: [],
      isLoadingStats: false,
      isLoadingUpcoming: false,
      isLoadingCategoryStats: false,
      error: null,
    });
  });

  it('should have initial state', () => {
    const state = useDashboardStore.getState();
    expect(state.stats).toBeNull();
    expect(state.upcomingEvents).toEqual([]);
    expect(state.categoryStats).toEqual([]);
  });

  it('should fetch stats successfully', async () => {
    const mockStats = { monthlyTotal: 100, yearlyTotal: 1200 } as SummaryStats;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockStats }),
    });

    await useDashboardStore.getState().fetchStats();

    expect(useDashboardStore.getState().stats).toEqual(mockStats);
    expect(useDashboardStore.getState().isLoadingStats).toBe(false);
  });

  it('should fetch upcoming events successfully', async () => {
    const mockEvents = [{ id: '1', name: 'Netflix', targetDate: '2026-02-01' }] as UpcomingEvent[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockEvents }),
    });

    await useDashboardStore.getState().fetchUpcomingEvents(5);

    expect(useDashboardStore.getState().upcomingEvents).toEqual(mockEvents);
    expect(mockFetch).toHaveBeenCalledWith('/api/stats/upcoming?limit=5');
  });

  it('should fetch category stats successfully', async () => {
    const mockCategoryStats = [
      { categoryId: '1', categoryName: 'Entertainement', monthlyTotal: 50 },
    ] as CategoryStats[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockCategoryStats }),
    });

    await useDashboardStore.getState().fetchCategoryStats();

    expect(useDashboardStore.getState().categoryStats).toEqual(mockCategoryStats);
  });

  it('should handle fetch stats error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fetch error'));
    await useDashboardStore.getState().fetchStats();
    expect(useDashboardStore.getState().error).toBe('Failed to fetch stats');
  });

  it('should handle fetch upcoming events error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fetch error'));
    await useDashboardStore.getState().fetchUpcomingEvents();
    expect(useDashboardStore.getState().error).toBe('Failed to fetch upcoming events');
  });

  it('should handle fetch category stats error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fetch error'));
    await useDashboardStore.getState().fetchCategoryStats();
    expect(useDashboardStore.getState().error).toBe('Failed to fetch category stats');
  });
});
