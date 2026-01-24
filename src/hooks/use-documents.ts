'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { ITEMS_PER_PAGE } from '@/lib/constants';
import type { DocumentType } from '@/config';
import { clientLogger } from '@/lib/client-logger';

export interface Document {
  id: string;
  name: string;
  type: DocumentType;
  customType?: string;
  documentNumber?: string;
  issueDate?: string;
  expiryDate: string;
  issuingAuthority?: string;
  url?: string;
  notes?: string;
  isActive: boolean;
  reminderLeadTime?: string | null;
  reminderRepeat?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentStats {
  documentCount: number;
  expiringDocumentCount: number;
  expiredDocumentCount: number;
  validDocumentCount: number;
}

export function useDocuments() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [stats, setStats] = useState<DocumentStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchDocuments = useCallback(
    async (
      params: {
        page?: number;
        limit?: number;
        search?: string;
        type?: string;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
      } = {}
    ) => {
      setIsLoading(true);
      try {
        const query = new URLSearchParams({
          page: (params.page || 1).toString(),
          limit: (params.limit || ITEMS_PER_PAGE).toString(),
          search: params.search || '',
          sortBy: params.sortBy || 'expiryDate',
          sortOrder: params.sortOrder || 'asc',
        });

        if (params.type) query.append('type', params.type);

        const response = await fetch(`/api/documents?${query.toString()}`);
        const data = await response.json();

        if (data.success) {
          setDocuments(data.data);
          setTotal(data.pagination.total);
          setPage(data.pagination.page);
          setTotalPages(data.pagination.pages);
        }
      } catch (err) {
        clientLogger.error('Failed to load documents', { context: 'useDocuments', err });
        toast.error('Failed to load documents');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch('/api/stats/summary');
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (err) {
      clientLogger.error('Failed to fetch stats', { context: 'useDocuments', err });
    }
  }, []);

  const createDocument = async (payload: Partial<Document>) => {
    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Document added');
        await Promise.all([fetchDocuments({ page }), fetchStats()]);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to add document');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update document', { context: 'useDocuments', err });
      return null;
    }
  };

  const updateDocument = async (id: string, payload: Partial<Document>) => {
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Document updated');
        await Promise.all([fetchDocuments({ page }), fetchStats()]);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update document');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update document', { context: 'useDocuments', err });
      return null;
    }
  };

  const deleteDocument = async (id: string) => {
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Document deleted');
        await Promise.all([fetchDocuments({ page }), fetchStats()]);
        return true;
      } else {
        toast.error(data.message || 'Failed to delete document');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to delete document', { context: 'useDocuments', err });
      return false;
    }
  };

  useEffect(() => {
    fetchDocuments();
    fetchStats();
  }, [fetchDocuments, fetchStats]);

  return {
    documents,
    stats,
    isLoading,
    total,
    page,
    totalPages,
    refresh: fetchDocuments,
    fetchStats,
    createDocument,
    updateDocument,
    deleteDocument,
  };
}
