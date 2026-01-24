'use client';

import { useDocumentStore } from '@/store/use-document-store';
import { useCallback } from 'react';

export { type Document, type DocumentStats } from '@/types';

export function useDocuments() {
  const documents = useDocumentStore((state) => state.documents);
  const stats = useDocumentStore((state) => state.stats);
  const isLoading = useDocumentStore((state) => state.isLoading);
  const pagination = useDocumentStore((state) => state.pagination);
  const fetchDocuments = useDocumentStore((state) => state.fetchDocuments);
  const fetchStats = useDocumentStore((state) => state.fetchStats);
  const createDocument = useDocumentStore((state) => state.createDocument);
  const updateDocument = useDocumentStore((state) => state.updateDocument);
  const deleteDocument = useDocumentStore((state) => state.deleteDocument);

  const refresh = useCallback(
    async (params?: Parameters<typeof fetchDocuments>[0]) => await fetchDocuments(params),
    [fetchDocuments]
  );

  return {
    documents,
    stats,
    isLoading,
    total: pagination.total,
    page: pagination.page,
    totalPages: pagination.totalPages,
    refresh,
    fetchStats,
    createDocument,
    updateDocument,
    deleteDocument,
  };
}
