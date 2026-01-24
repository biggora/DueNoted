'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { clientLogger } from '@/lib/client-logger';

export type ReminderPriority = 'low' | 'medium' | 'high';

export interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  priority: ReminderPriority;
  isCompleted: boolean;
  entityType?: 'subscription' | 'document' | 'manual';
  entityId?: string;
  createdAt: string;
  updatedAt: string;
}

export function useReminders(
  params: {
    completed?: boolean | 'all';
    limit?: number;
  } = {}
) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [total, setTotal] = useState(0);

  const fetchReminders = useCallback(async () => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams({
        limit: (params.limit || 100).toString(),
      });

      if (params.completed !== 'all') {
        query.append('completed', (params.completed ?? false).toString());
      }

      const response = await fetch(`/api/reminders?${query.toString()}`);
      const data = await response.json();

      if (data.success) {
        setReminders(data.data);
        setTotal(data.pagination.total);
      }
    } catch (err) {
      clientLogger.error('Failed to load reminders', { context: 'useReminders', err });
      toast.error('Failed to load reminders');
    } finally {
      setIsLoading(false);
    }
  }, [params.completed, params.limit]);

  const createReminder = async (payload: Partial<Reminder>) => {
    try {
      const response = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Reminder added');
        fetchReminders();
        return data.data;
      } else {
        toast.error(data.message || 'Failed to add reminder');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update reminder', { context: 'useReminders', err });
      return null;
    }
  };

  const updateReminder = async (id: string, payload: Partial<Reminder>) => {
    try {
      const response = await fetch(`/api/reminders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        if (payload.isCompleted !== undefined) {
          toast.success(payload.isCompleted ? 'Marked as completed' : 'Marked as active');
        } else {
          toast.success('Reminder updated');
        }
        fetchReminders();
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update reminder');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update reminder', { context: 'useReminders', err });
      return null;
    }
  };

  const toggleComplete = async (id: string, currentStatus: boolean) => {
    return updateReminder(id, { isCompleted: !currentStatus });
  };

  const deleteReminder = async (id: string) => {
    try {
      const response = await fetch(`/api/reminders/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Reminder deleted');
        fetchReminders();
        return true;
      } else {
        toast.error(data.message || 'Failed to delete reminder');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to delete reminder', { context: 'useReminders', err });
      return false;
    }
  };

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  return {
    reminders,
    isLoading,
    total,
    refresh: fetchReminders,
    createReminder,
    updateReminder,
    deleteReminder,
    toggleComplete,
  };
}
