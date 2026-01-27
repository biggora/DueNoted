import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useDocumentStore } from './use-document-store';
import { toast } from 'sonner';
import { Document, DocumentStats } from '@/types';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useDocumentStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useDocumentStore.setState({
      documents: [],
      stats: null,
      isLoading: false,
      pagination: {
        total: 0,
        page: 1,
        totalPages: 1,
        limit: 10,
      },
      filters: {
        sortBy: 'expiryDate',
        sortOrder: 'asc',
      },
    });
  });

  it('should have initial state', () => {
    const state = useDocumentStore.getState();
    expect(state.documents).toEqual([]);
    expect(state.isLoading).toBe(false);
  });

  it('should set filters correctly', () => {
    useDocumentStore.getState().setFilters({ search: 'passport' });
    expect(useDocumentStore.getState().filters.search).toBe('passport');
  });

  it('should fetch documents successfully', async () => {
    const mockDocs = [{ id: '1', name: 'Passport' }] as Document[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: mockDocs,
        pagination: { total: 1, page: 1, pages: 1 },
      }),
    });

    await useDocumentStore.getState().fetchDocuments({ search: 'passport' });

    expect(useDocumentStore.getState().documents).toEqual(mockDocs);
    expect(useDocumentStore.getState().isLoading).toBe(false);
    expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('search=passport'));
  });

  it('should fetch stats successfully', async () => {
    const mockStats = { documentCount: 5 } as unknown as DocumentStats;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockStats }),
    });

    await useDocumentStore.getState().fetchStats();

    expect(useDocumentStore.getState().stats).toEqual(mockStats);
  });

  it('should create document and refetch data', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { id: 'new' },
        pagination: { total: 1, page: 1, pages: 1 },
      }),
    });

    await useDocumentStore.getState().createDocument({ name: 'New Doc' });

    expect(toast.success).toHaveBeenCalledWith('Document added');
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/documents',
      expect.objectContaining({ method: 'POST' })
    );
    // 1 call for create, 1 for fetchDocuments, 1 for fetchStats
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('should update document and refetch data', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { id: '1', name: 'Updated Doc' },
        pagination: { total: 1, page: 1, pages: 1 },
      }),
    });

    const result = await useDocumentStore.getState().updateDocument('1', { name: 'Updated Doc' });

    expect(result?.name).toBe('Updated Doc');
    expect(toast.success).toHaveBeenCalledWith('Document updated');
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/documents/1',
      expect.objectContaining({ method: 'PATCH' })
    );
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('should delete document and refetch data', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        pagination: { total: 0, page: 1, pages: 1 },
      }),
    });

    const success = await useDocumentStore.getState().deleteDocument('1');

    expect(success).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('Document deleted');
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/documents/1',
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(mockFetch).toHaveBeenCalledTimes(3); // delete + fetchDocuments + fetchStats
  });

  it('should handle create document failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));
    const result = await useDocumentStore.getState().createDocument({ name: 'New Doc' });
    expect(result).toBeNull();
  });

  it('should handle update document failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));
    const result = await useDocumentStore.getState().updateDocument('1', { name: 'Updated name' });
    expect(result).toBeNull();
  });

  it('should handle delete document failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));
    const success = await useDocumentStore.getState().deleteDocument('1');
    expect(success).toBe(false);
  });
});
