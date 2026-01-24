import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useNotificationStore } from './use-notification-store';
import { Notification } from '@/types';

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useNotificationStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useNotificationStore.setState({
      notifications: [],
      unreadCount: 0,
      isLoading: false,
      error: null,
      pagination: {
        total: 0,
        page: 1,
        limit: 10,
        pages: 1,
      },
    });
  });

  it('should have initial state', () => {
    const state = useNotificationStore.getState();
    expect(state.notifications).toEqual([]);
    expect(state.unreadCount).toBe(0);
  });

  it('should fetch notifications and unread count', async () => {
    const mockNotifications = [{ id: '1', title: 'Test', isRead: false }] as Notification[];
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: mockNotifications,
          pagination: { total: 1, page: 1, pages: 1, limit: 10 },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, pagination: { total: 1 } }),
      });

    await useNotificationStore.getState().fetchNotifications();

    expect(useNotificationStore.getState().notifications).toEqual(mockNotifications);
    expect(useNotificationStore.getState().unreadCount).toBe(1);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/notifications?page=1&limit=10')
    );
  });

  it('should mark as read correctly', async () => {
    const initialNotifications = [{ id: '1', title: 'Test', isRead: false }] as Notification[];
    useNotificationStore.setState({ notifications: initialNotifications, unreadCount: 1 });

    mockFetch.mockResolvedValueOnce({ ok: true });

    await useNotificationStore.getState().markAsRead('1');

    expect(useNotificationStore.getState().notifications[0].isRead).toBe(true);
    expect(useNotificationStore.getState().unreadCount).toBe(0);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/notifications/1/read',
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('should delete notification correctly', async () => {
    const initialNotifications = [{ id: '1', title: 'Test', isRead: false }] as Notification[];
    useNotificationStore.setState({ notifications: initialNotifications, unreadCount: 1 });

    mockFetch.mockResolvedValueOnce({ ok: true });

    await useNotificationStore.getState().deleteNotification('1');

    expect(useNotificationStore.getState().notifications).toEqual([]);
    expect(useNotificationStore.getState().unreadCount).toBe(0);
  });
});
