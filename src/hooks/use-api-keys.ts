'use client';

import { useApiKeysStore, ApiKey } from '@/store/use-api-keys-store';
import { useCallback } from 'react';

export type { ApiKey };

export function useApiKeys() {
  const keys = useApiKeysStore((state) => state.keys);
  const isLoading = useApiKeysStore((state) => state.isLoading);
  const error = useApiKeysStore((state) => state.error);

  const fetchKeysAction = useApiKeysStore((state) => state.fetchKeys);
  const createKey = useApiKeysStore((state) => state.createKey);
  const deleteKey = useApiKeysStore((state) => state.deleteKey);

  const fetchKeys = useCallback(() => {
    return fetchKeysAction();
  }, [fetchKeysAction]);

  return {
    keys,
    isLoading,
    error,
    fetchKeys,
    createKey,
    deleteKey,
  };
}
