import { create } from 'zustand';
import { Document, DocumentStats } from '@/types';
import { ITEMS_PER_PAGE } from '@/lib/constants';
import { toast } from 'sonner';
import { clientLogger } from '@/lib/client-logger';

interface DocumentFilters {
  search?: string;
  type?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface DocumentState {
  // State
  documents: Document[];
  stats: DocumentStats | null;
  isLoading: boolean;
  pagination: {
    total: number;
    page: number;
    totalPages: number;
    limit: number;
  };
  filters: DocumentFilters;

  // Actions
  fetchDocuments: (params?: { page?: number; limit?: number } & DocumentFilters) => Promise<void>;
  fetchStats: () => Promise<void>;
  createDocument: (payload: Partial<Document>) => Promise<Document | null>;
  updateDocument: (id: string, payload: Partial<Document>) => Promise<Document | null>;
  deleteDocument: (id: string) => Promise<boolean>;
  setFilters: (filters: Partial<DocumentFilters>) => void;
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  documents: [],
  stats: null,
  isLoading: false,
  pagination: {
    total: 0,
    page: 1,
    totalPages: 1,
    limit: ITEMS_PER_PAGE,
  },
  filters: {
    sortBy: 'expiryDate',
    sortOrder: 'asc',
  },

  setFilters: (newFilters) => {
    set((state) => ({ filters: { ...state.filters, ...newFilters } }));
  },

  fetchDocuments: async (params = {}) => {
    set({ isLoading: true });

    // Merge current filters with passed params
    const currentFilters = get().filters;
    const page = params.page || get().pagination.page;
    const limit = params.limit || get().pagination.limit;

    const filters = {
      ...currentFilters,
      ...params,
    };

    try {
      const query = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        search: filters.search || '',
        sortBy: filters.sortBy || 'expiryDate',
        sortOrder: filters.sortOrder || 'asc',
      });

      if (filters.type) query.append('type', filters.type);

      const response = await fetch(`/api/documents?${query.toString()}`);
      const data = await response.json();

      if (data.success) {
        set({
          documents: data.data,
          pagination: {
            total: data.pagination.total,
            page: data.pagination.page,
            totalPages: data.pagination.pages,
            limit: limit,
          },
          filters: { ...filters },
        });
      }
    } catch (err) {
      clientLogger.error('Failed to load documents', { context: 'useDocumentStore', err });
      toast.error('Failed to load documents');
    } finally {
      set({ isLoading: false });
    }
  },

  fetchStats: async () => {
    try {
      const response = await fetch('/api/stats/summary');
      const data = await response.json();
      if (data.success) {
        set({ stats: data.data });
      }
    } catch (err) {
      clientLogger.error('Failed to fetch stats', { context: 'useDocumentStore', err });
    }
  },

  createDocument: async (payload) => {
    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Document added');
        await Promise.all([
          get().fetchDocuments({ page: 1 }), // Reset to page 1 on create
          get().fetchStats(),
        ]);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to add document');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to create document', { context: 'useDocumentStore', err });
      return null;
    }
  },

  updateDocument: async (id, payload) => {
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Document updated');
        await Promise.all([get().fetchDocuments(), get().fetchStats()]);
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update document');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update document', { context: 'useDocumentStore', err });
      return null;
    }
  },

  deleteDocument: async (id) => {
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        toast.success('Document deleted');
        await Promise.all([get().fetchDocuments(), get().fetchStats()]);
        return true;
      } else {
        toast.error(data.message || 'Failed to delete document');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to delete document', { context: 'useDocumentStore', err });
      return false;
    }
  },
}));
