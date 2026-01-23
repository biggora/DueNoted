import { useState, useEffect, useCallback } from 'react';
import { NotificationEntity } from '@/entities/Notification.entity';

interface UseNotificationsOptions {
  isRead?: boolean;
  type?: 'info' | 'warning' | 'danger';
  pollingInterval?: number; // milliseconds
  page?: number;
  limit?: number;
}

interface UseNotificationsReturn {
  notifications: NotificationEntity[];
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
  const { isRead, type, pollingInterval = 30000, page = 1, limit = 10 } = options;
  const [notifications, setNotifications] = useState<NotificationEntity[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    pages: 1,
  });
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', String(limit));

      if (isRead !== undefined) {
        params.append('isRead', String(isRead));
      }

      if (type) {
        params.append('type', type);
      }

      const response = await fetch(`/api/notifications?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }

      const data = await response.json();
      setNotifications(data.data || []);

      if (data.pagination) {
        setPagination(data.pagination);
      }

      // Fetch unread count separately if we're not filtering by read status
      if (isRead === undefined) {
        const unreadResponse = await fetch('/api/notifications?isRead=false&limit=1');
        const unreadData = await unreadResponse.json();
        setUnreadCount(unreadData.pagination?.total || 0);
      } else {
        // If we are filtering by unread, the total count in pagination is the unread count
        // If we are filtering by read, we should probably still fetch unread count, but for now let's keep it simple
        // Actually, let's always fetch global unread count to keep the badge correct
        const unreadResponse = await fetch('/api/notifications?isRead=false&limit=1');
        const unreadData = await unreadResponse.json();
        setUnreadCount(unreadData.pagination?.total || 0);
      }

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  }, [isRead, type, page, limit]);

  const markAsRead = async (id: string) => {
    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead: true }),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to mark notification as read');
      }

      // Update local state
      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === id ? { ...notification, isRead: true } : notification
        )
      );

      // Update unread count
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const markAsUnread = async (id: string) => {
    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead: false }),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to mark notification as unread');
      }

      // Update local state
      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === id ? { ...notification, isRead: false } : notification
        )
      );

      // Update unread count
      setUnreadCount((prev) => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const markAllAsRead = async () => {
    try {
      const response = await fetch('/api/notifications/read-all', {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to mark all notifications as read');
      }

      // Update local state
      setNotifications((prev) => prev.map((notification) => ({ ...notification, isRead: true })));

      setUnreadCount(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const refresh = async () => {
    setIsLoading(true);
    await fetchNotifications();
  };

  const deleteNotification = async (id: string) => {
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete notification');
      }

      // Update local state
      const deletedNotification = notifications.find((n) => n.id === id);
      setNotifications((prev) => prev.filter((notification) => notification.id !== id));

      // Update unread count if the deleted notification was unread
      if (deletedNotification && !deletedNotification.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const clearAll = async () => {
    try {
      const response = await fetch('/api/notifications/clear-all', {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to clear notifications');
      }

      // Update local state
      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  useEffect(() => {
    fetchNotifications();

    // Set up polling if interval is provided
    if (pollingInterval > 0) {
      const intervalId = setInterval(fetchNotifications, pollingInterval);
      return () => clearInterval(intervalId);
    }
  }, [fetchNotifications, pollingInterval]);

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
    refresh,
  };
}
