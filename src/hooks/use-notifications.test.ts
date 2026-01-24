/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useNotifications } from './use-notifications';
import { useNotificationStore } from '@/store/use-notification-store';

// Mock the store
vi.mock('@/store/use-notification-store', () => ({
  useNotificationStore: vi.fn((selector) => {
    const mockState = {
      notifications: [{ id: '1', title: 'Test Notification', isRead: false, type: 'info' }],
      unreadCount: 1,
      isLoading: false,
      error: null,
      pagination: { total: 1, page: 1, limit: 10, pages: 1 },
      fetchNotifications: vi.fn(),
      markAsRead: vi.fn(),
      markAsUnread: vi.fn(),
      markAllAsRead: vi.fn(),
      deleteNotification: vi.fn(),
      clearAll: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useNotifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return notifications from store', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.notifications).toEqual([
      { id: '1', title: 'Test Notification', isRead: false, type: 'info' },
    ]);
  });

  it('should return unread count from store', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.unreadCount).toBe(1);
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return error state', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.error).toBeNull();
  });

  it('should return pagination info', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.pagination).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      pages: 1,
    });
  });

  it('should provide markAsRead function', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.markAsRead).toBeDefined();
    expect(typeof result.current.markAsRead).toBe('function');
  });

  it('should provide markAsUnread function', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.markAsUnread).toBeDefined();
    expect(typeof result.current.markAsUnread).toBe('function');
  });

  it('should provide markAllAsRead function', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.markAllAsRead).toBeDefined();
    expect(typeof result.current.markAllAsRead).toBe('function');
  });

  it('should provide deleteNotification function', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.deleteNotification).toBeDefined();
    expect(typeof result.current.deleteNotification).toBe('function');
  });

  it('should provide clearAll function', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.clearAll).toBeDefined();
    expect(typeof result.current.clearAll).toBe('function');
  });

  it('should provide refresh function', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current.refresh).toBeDefined();
    expect(typeof result.current.refresh).toBe('function');
  });

  it('should call fetchNotifications with options on refresh', async () => {
    const mockFetchNotifications = vi.fn().mockResolvedValue(undefined);
    (
      useNotificationStore as unknown as {
        mockImplementation: (cb: (selector: any) => any) => void;
      }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          notifications: [],
          unreadCount: 0,
          isLoading: false,
          error: null,
          pagination: { total: 0, page: 1, limit: 10, pages: 0 },
          fetchNotifications: mockFetchNotifications,
          markAsRead: vi.fn(),
          markAsUnread: vi.fn(),
          markAllAsRead: vi.fn(),
          deleteNotification: vi.fn(),
          clearAll: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() =>
      useNotifications({ isRead: false, type: 'warning', page: 2, limit: 20 })
    );
    await result.current.refresh();

    expect(mockFetchNotifications).toHaveBeenCalledWith({
      isRead: false,
      type: 'warning',
      page: 2,
      limit: 20,
    });
  });

  it('should use default polling interval when not specified', () => {
    const mockFetchNotifications = vi.fn();
    (
      useNotificationStore as unknown as {
        mockImplementation: (cb: (selector: any) => any) => void;
      }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          notifications: [],
          unreadCount: 0,
          isLoading: false,
          error: null,
          pagination: { total: 0, page: 1, limit: 10, pages: 0 },
          fetchNotifications: mockFetchNotifications,
          markAsRead: vi.fn(),
          markAsUnread: vi.fn(),
          markAllAsRead: vi.fn(),
          deleteNotification: vi.fn(),
          clearAll: vi.fn(),
        });
      }
    });

    renderHook(() => useNotifications());

    // Default polling interval is 30000ms, fetch should be called on mount
    expect(mockFetchNotifications).toHaveBeenCalled();
  });

  it('should pass options to fetchNotifications on mount', () => {
    const mockFetchNotifications = vi.fn();
    (
      useNotificationStore as unknown as {
        mockImplementation: (cb: (selector: any) => any) => void;
      }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          notifications: [],
          unreadCount: 0,
          isLoading: false,
          error: null,
          pagination: { total: 0, page: 1, limit: 10, pages: 0 },
          fetchNotifications: mockFetchNotifications,
          markAsRead: vi.fn(),
          markAsUnread: vi.fn(),
          markAllAsRead: vi.fn(),
          deleteNotification: vi.fn(),
          clearAll: vi.fn(),
        });
      }
    });

    renderHook(() => useNotifications({ isRead: true, page: 1, limit: 5 }));

    expect(mockFetchNotifications).toHaveBeenCalledWith({
      isRead: true,
      page: 1,
      limit: 5,
      type: undefined,
    });
  });
});
