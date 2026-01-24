'use client';

import { useReminderStore } from '@/store/use-reminder-store';
import { useCallback, useEffect } from 'react';

export { type Reminder, type ReminderPriority } from '@/types';

interface ReminderFilters {
  completed?: boolean | 'all';
  limit?: number;
}

export function useReminders(params: ReminderFilters = {}) {
  const { completed, limit } = params;
  const reminders = useReminderStore((state) => state.reminders);
  const isLoading = useReminderStore((state) => state.isLoading);
  const pagination = useReminderStore((state) => state.pagination);
  const fetchReminders = useReminderStore((state) => state.fetchReminders);
  const createReminder = useReminderStore((state) => state.createReminder);
  const updateReminder = useReminderStore((state) => state.updateReminder);
  const deleteReminder = useReminderStore((state) => state.deleteReminder);
  const toggleComplete = useReminderStore((state) => state.toggleComplete);

  const refresh = useCallback(
    () => fetchReminders({ completed, limit }),
    [fetchReminders, completed, limit]
  );

  useEffect(() => {
    fetchReminders({ completed, limit });
  }, [fetchReminders, completed, limit]);

  return {
    reminders,
    isLoading,
    total: pagination.total,
    refresh,
    createReminder,
    updateReminder,
    deleteReminder,
    toggleComplete,
  };
}
