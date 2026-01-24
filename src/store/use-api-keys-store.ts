import { create } from 'zustand';
import { clientLogger } from '@/lib/client-logger';

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  permission: 'read-only' | 'sync' | 'full-access';
  lastUsedAt?: string;
  createdAt: string;
}

interface ApiKeysState {
  keys: ApiKey[];
  isLoading: boolean;
  error: string | null;

  fetchKeys: () => Promise<void>;
  createKey: (
    name: string,
    permission: string
  ) => Promise<{ success: boolean; data?: ApiKey; key?: string; message?: string }>;
  deleteKey: (id: string) => Promise<boolean>;
}

export const useApiKeysStore = create<ApiKeysState>((set, get) => ({
  keys: [],
  isLoading: false,
  error: null,

  fetchKeys: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/settings/api-keys');
      const data = await response.json();
      if (data.success) {
        set({ keys: data.data });
      } else {
        set({ error: data.message });
      }
    } catch (error) {
      clientLogger.error('Failed to fetch API keys', { context: 'useApiKeysStore', error });
      set({ error: 'Failed to load API keys' });
    } finally {
      set({ isLoading: false });
    }
  },

  createKey: async (name, permission) => {
    try {
      const response = await fetch('/api/settings/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, permission }),
      });
      const data = await response.json();
      if (data.success) {
        set({ keys: [data.data, ...get().keys] });
        return { success: true, data: data.data, key: data.key };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      clientLogger.error('Failed to create API key', { context: 'useApiKeysStore', error });
      return { success: false, message: 'Failed to create API key' };
    }
  },

  deleteKey: async (id) => {
    try {
      const response = await fetch(`/api/settings/api-keys/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        set({ keys: get().keys.filter((k) => k.id !== id) });
        return true;
      }
      return false;
    } catch (error) {
      clientLogger.error('Failed to delete API key', { context: 'useApiKeysStore', error });
      return false;
    }
  },
}));
