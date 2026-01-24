'use client';

import { useIntegrationsStore, AuthProvider } from '@/store/use-integrations-store';
import { useCallback } from 'react';

export type { AuthProvider };

export function useIntegrations() {
  const providers = useIntegrationsStore((state) => state.providers);
  const isLoading = useIntegrationsStore((state) => state.isLoading);
  const error = useIntegrationsStore((state) => state.error);

  const fetchProvidersAction = useIntegrationsStore((state) => state.fetchProviders);
  const createProvider = useIntegrationsStore((state) => state.createProvider);
  const updateProvider = useIntegrationsStore((state) => state.updateProvider);
  const deleteProvider = useIntegrationsStore((state) => state.deleteProvider);

  const fetchProviders = useCallback(() => {
    return fetchProvidersAction();
  }, [fetchProvidersAction]);

  return {
    providers,
    isLoading,
    error,
    fetchProviders,
    createProvider,
    updateProvider,
    deleteProvider,
  };
}
