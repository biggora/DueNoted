import { create } from 'zustand';
import { Notification } from '@/types';
import { clientLogger } from '@/lib/client-logger';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };

  fetchNotifications: (params?: {
    page?: number;
    limit?: number;
    isRead?: boolean;
    type?: string;
  }) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAsUnread: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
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

  fetchNotifications: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const query = new URLSearchParams();
      query.append('page', (params.page || get().pagination.page).toString());
      query.append('limit', (params.limit || get().pagination.limit).toString());

      if (params.isRead !== undefined) {
        query.append('isRead', String(params.isRead));
      }
      if (params.type) {
        query.append('type', params.type);
      }

      const response = await fetch(`/api/notifications?${query.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch notifications');

      const data = await response.json();
      set({
        notifications: data.data || [],
        pagination: data.pagination || get().pagination,
      });

      // Also fetch unread count if we are not specifically filtering by IsRead=false
      // Optimization: if filter is isRead=false, pagination.total IS unread count (roughly).
      // But let's stick to explicit count fetch for accuracy.
      await get().fetchUnreadCount();
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'An error occurred' });
      clientLogger.error('Failed to fetch notifications', { context: 'useNotificationStore', err });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const unreadResponse = await fetch('/api/notifications?isRead=false&limit=1');
      if (unreadResponse.ok) {
        const unreadData = await unreadResponse.json();
        set({ unreadCount: unreadData.pagination?.total || 0 });
      }
    } catch (err) {
      // silent fail for unread count
      clientLogger.error('Failed to fetch unread count', { context: 'useNotificationStore', err });
    }
  },

  markAsRead: async (id) => {
    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRead: true }),
      });
      if (!response.ok) throw new Error('Failed to mark read');

      set((state) => ({
        notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (err) {
      // Revert or show error
      clientLogger.error('Failed markAsRead', { context: 'useNotificationStore', err });
    }
  },

  markAsUnread: async (id) => {
    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRead: false }),
      });
      if (!response.ok) throw new Error('Failed to mark unread');

      set((state) => ({
        notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: false } : n)),
        unreadCount: state.unreadCount + 1,
      }));
    } catch (err) {
      clientLogger.error('Failed markAsUnread', { context: 'useNotificationStore', err });
    }
  },

  markAllAsRead: async () => {
    try {
      const response = await fetch('/api/notifications/read-all', { method: 'POST' });
      if (!response.ok) throw new Error('Failed');

      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
    } catch (err) {
      clientLogger.error('Failed markAllAsRead', { context: 'useNotificationStore', err });
    }
  },

  deleteNotification: async (id) => {
    try {
      const response = await fetch(`/api/notifications/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed');

      // Check if it was unread to decrement count
      const notification = get().notifications.find((n) => n.id === id);
      const wasUnread = notification && !notification.isRead;

      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
        unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
      }));
    } catch (err) {
      clientLogger.error('Failed deleteNotification', { context: 'useNotificationStore', err });
    }
  },

  clearAll: async () => {
    try {
      const response = await fetch('/api/notifications/clear-all', { method: 'POST' });
      if (!response.ok) throw new Error('Failed');

      set({ notifications: [], unreadCount: 0 });
    } catch (err) {
      clientLogger.error('Failed clearAll', { context: 'useNotificationStore', err });
    }
  },
}));
