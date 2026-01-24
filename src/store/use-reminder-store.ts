import { create } from 'zustand';
import { Reminder } from '@/types';
import { toast } from 'sonner';
import { clientLogger } from '@/lib/client-logger';

interface ReminderFilters {
  completed?: boolean | 'all';
  limit?: number;
}

interface ReminderState {
  reminders: Reminder[];
  isLoading: boolean;
  pagination: {
    total: number;
    limit: number;
  };
  filters: ReminderFilters;

  fetchReminders: (params?: ReminderFilters) => Promise<void>;
  createReminder: (payload: Partial<Reminder>) => Promise<Reminder | null>;
  updateReminder: (id: string, payload: Partial<Reminder>) => Promise<Reminder | null>;
  deleteReminder: (id: string) => Promise<boolean>;
  toggleComplete: (id: string, currentStatus: boolean) => Promise<Reminder | null>;
}

export const useReminderStore = create<ReminderState>((set, get) => ({
  reminders: [],
  isLoading: false,
  pagination: {
    total: 0,
    limit: 100,
  },
  filters: {},

  fetchReminders: async (params = {}) => {
    set({ isLoading: true });

    const limit = params.limit || 100;
    const completed = params.completed;

    try {
      const query = new URLSearchParams({
        limit: limit.toString(),
      });

      if (completed !== undefined && completed !== 'all') {
        query.append('completed', completed.toString());
      }

      const response = await fetch(`/api/reminders?${query.toString()}`);
      const data = await response.json();

      if (data.success) {
        set({
          reminders: data.data,
          pagination: {
            total: data.pagination.total,
            limit: limit,
          },
          filters: params,
        });
      }
    } catch (err) {
      clientLogger.error('Failed to load reminders', { context: 'useReminderStore', err });
      toast.error('Failed to load reminders');
    } finally {
      set({ isLoading: false });
    }
  },

  createReminder: async (payload) => {
    try {
      const response = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Reminder added');
        get().fetchReminders(get().filters);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to add reminder');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to create reminder', { context: 'useReminderStore', err });
      return null;
    }
  },

  updateReminder: async (id, payload) => {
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
        get().fetchReminders(get().filters);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update reminder');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update reminder', { context: 'useReminderStore', err });
      return null;
    }
  },

  toggleComplete: async (id, currentStatus) => {
    return get().updateReminder(id, { isCompleted: !currentStatus });
  },

  deleteReminder: async (id) => {
    try {
      const response = await fetch(`/api/reminders/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Reminder deleted');
        get().fetchReminders(get().filters);
        return true;
      } else {
        toast.error(data.message || 'Failed to delete reminder');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to delete reminder', { context: 'useReminderStore', err });
      return false;
    }
  },
}));
