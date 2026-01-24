'use client';

import { useNotificationStore } from '@/store/use-notification-store';
import { useCallback, useEffect } from 'react';
import { Notification } from '@/types';

// Map Entity type to shared type if needed, but for now assuming compatible structure
// The hook originally used NotificationEntity, now we use Notification interface.
// If NotificationEntity has methods or extra props, we might need adjustments.
// But mostly these are data objects.

interface UseNotificationsOptions {
  isRead?: boolean;
  type?: 'info' | 'warning' | 'danger';
  pollingInterval?: number; // milliseconds
  page?: number;
  limit?: number;
}

interface UseNotificationsReturn {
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
  markAsRead: (id: string) => Promise<void>;
  markAsUnread: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useNotifications(options: UseNotificationsOptions = {}): UseNotificationsReturn {
  const notifications = useNotificationStore((state) => state.notifications);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const isLoading = useNotificationStore((state) => state.isLoading);
  const error = useNotificationStore((state) => state.error);
  const pagination = useNotificationStore((state) => state.pagination);

  const fetchNotifications = useNotificationStore((state) => state.fetchNotifications);
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAsUnread = useNotificationStore((state) => state.markAsUnread);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);
  const deleteNotification = useNotificationStore((state) => state.deleteNotification);
  const clearAll = useNotificationStore((state) => state.clearAll);

  const { isRead, type, pollingInterval = 30000, page = 1, limit = 10 } = options;

  const refreshAction = useCallback(async () => {
    return fetchNotifications({ page, limit, isRead, type });
  }, [fetchNotifications, page, limit, isRead, type]);

  useEffect(() => {
    fetchNotifications({ page, limit, isRead, type });

    if (pollingInterval > 0) {
      const intervalId = setInterval(() => {
        fetchNotifications({ page, limit, isRead, type });
      }, pollingInterval);
      return () => clearInterval(intervalId);
    }
  }, [fetchNotifications, page, limit, isRead, type, pollingInterval]);

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    pagination,
    markAsRead,
    markAsUnread,
    markAllAsRead,
    deleteNotification,
    clearAll,
    refresh: refreshAction,
  };
}
