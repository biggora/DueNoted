import { create } from 'zustand';
import { clientLogger } from '@/lib/client-logger';

export interface AuthProvider {
  id: string;
  name: string;
  slug: string;
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  authorizationUrl?: string;
  tokenUrl?: string;
  userInfoUrl?: string;
  scopes: string;
}

interface IntegrationsState {
  providers: AuthProvider[];
  isLoading: boolean;
  error: string | null;

  fetchProviders: () => Promise<void>;
  createProvider: (data: Record<string, unknown>) => Promise<boolean>;
  updateProvider: (data: Record<string, unknown>) => Promise<boolean>;
  deleteProvider: (id: string) => Promise<boolean>;
}

export const useIntegrationsStore = create<IntegrationsState>((set, get) => ({
  providers: [],
  isLoading: false,
  error: null,

  fetchProviders: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/admin/integrations');
      const data = await res.json();
      if (data.success) {
        set({ providers: data.data });
      } else {
        set({ error: data.message });
      }
    } catch (error) {
      clientLogger.error('Failed to fetch integrations', {
        context: 'useIntegrationsStore',
        error,
      });
      set({ error: 'Failed to load integrations' });
    } finally {
      set({ isLoading: false });
    }
  },

  createProvider: async (data: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/admin/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        await get().fetchProviders();
        return true;
      }
      return false;
    } catch (error) {
      clientLogger.error('Failed to create integration', {
        context: 'useIntegrationsStore',
        error,
      });
      return false;
    }
  },

  updateProvider: async (data: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/admin/integrations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        await get().fetchProviders();
        return true;
      }
      return false;
    } catch (error) {
      clientLogger.error('Failed to update integration', {
        context: 'useIntegrationsStore',
        error,
      });
      return false;
    }
  },

  deleteProvider: async (id) => {
    try {
      const res = await fetch(`/api/admin/integrations?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        await get().fetchProviders();
        return true;
      }
      return false;
    } catch (error) {
      clientLogger.error('Failed to delete integration', {
        context: 'useIntegrationsStore',
        error,
      });
      return false;
    }
  },
}));
