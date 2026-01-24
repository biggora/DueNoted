import { create } from 'zustand';
import { clientLogger } from '@/lib/client-logger';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  locale: string;
  theme: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

interface UsersState {
  users: User[];
  isLoading: boolean;
  error: string | null;

  fetchUsers: (params?: Record<string, string>) => Promise<void>;
  createUser: (data: Record<string, unknown>) => Promise<{ success: boolean; message?: string }>;
  updateUser: (
    id: string,
    data: Record<string, unknown>
  ) => Promise<{ success: boolean; message?: string }>;
  deleteUser: (id: string) => Promise<{ success: boolean; message?: string }>;
}

export const useUsersStore = create<UsersState>((set, get) => ({
  users: [],
  isLoading: false,
  error: null,

  fetchUsers: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const searchParams = new URLSearchParams(params);
      const res = await fetch(`/api/users?${searchParams}`);
      const data = await res.json();
      if (data.success) {
        set({ users: data.data });
      } else {
        set({ error: data.message });
      }
    } catch (error) {
      clientLogger.error('Failed to fetch users', { context: 'useUsersStore', error });
      set({ error: 'Failed to load users' });
    } finally {
      set({ isLoading: false });
    }
  },

  createUser: async (data: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const responseData = await res.json();
      if (responseData.success) {
        await get().fetchUsers();
      }
      return responseData;
    } catch (error) {
      clientLogger.error('Failed to create user', { context: 'useUsersStore', error });
      return { success: false, message: 'Failed to create user' };
    }
  },

  updateUser: async (id, data: Record<string, unknown>) => {
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const responseData = await res.json();
      if (responseData.success) {
        await get().fetchUsers();
      }
      return responseData;
    } catch (error) {
      clientLogger.error('Failed to update user', { context: 'useUsersStore', error });
      return { success: false, message: 'Failed to update user' };
    }
  },

  deleteUser: async (id) => {
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      const responseData = await res.json();
      if (responseData.success) {
        await get().fetchUsers();
      }
      return responseData;
    } catch (error) {
      clientLogger.error('Failed to delete user', { context: 'useUsersStore', error });
      return { success: false, message: 'Failed to delete user' };
    }
  },
}));
