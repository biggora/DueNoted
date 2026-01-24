/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDocuments } from './use-documents';
import { useDocumentStore } from '@/store/use-document-store';

// Mock the store
vi.mock('@/store/use-document-store', () => ({
  useDocumentStore: vi.fn((selector) => {
    const mockState = {
      documents: [{ id: '1', name: 'Invoice.pdf', type: 'invoice', expiryDate: new Date() }],
      stats: {
        totalDocuments: 50,
        expiringSoonCount: 3,
        expiredCount: 5,
      },
      isLoading: false,
      pagination: { total: 50, page: 1, totalPages: 5 },
      fetchDocuments: vi.fn(),
      fetchStats: vi.fn(),
      createDocument: vi.fn(),
      updateDocument: vi.fn(),
      deleteDocument: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useDocuments', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return documents from store', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.documents).toEqual([
      { id: '1', name: 'Invoice.pdf', type: 'invoice', expiryDate: expect.any(Date) },
    ]);
  });

  it('should return stats from store', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.stats).toEqual({
      totalDocuments: 50,
      expiringSoonCount: 3,
      expiredCount: 5,
    });
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return pagination info as individual properties', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.total).toBe(50);
    expect(result.current.page).toBe(1);
    expect(result.current.totalPages).toBe(5);
  });

  it('should provide refresh function', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.refresh).toBeDefined();
    expect(typeof result.current.refresh).toBe('function');
  });

  it('should provide fetchStats function', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.fetchStats).toBeDefined();
    expect(typeof result.current.fetchStats).toBe('function');
  });

  it('should provide createDocument function', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.createDocument).toBeDefined();
    expect(typeof result.current.createDocument).toBe('function');
  });

  it('should provide updateDocument function', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.updateDocument).toBeDefined();
    expect(typeof result.current.updateDocument).toBe('function');
  });

  it('should provide deleteDocument function', () => {
    const { result } = renderHook(() => useDocuments());

    expect(result.current.deleteDocument).toBeDefined();
    expect(typeof result.current.deleteDocument).toBe('function');
  });

  it('should call fetchDocuments when refresh is invoked with params', async () => {
    const mockFetchDocuments = vi.fn().mockResolvedValue(undefined);
    (
      useDocumentStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          documents: [],
          stats: {},
          isLoading: false,
          pagination: { total: 0, page: 1, totalPages: 0 },
          fetchDocuments: mockFetchDocuments,
          fetchStats: vi.fn(),
          createDocument: vi.fn(),
          updateDocument: vi.fn(),
          deleteDocument: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useDocuments());
    await result.current.refresh({ page: 2, limit: 20 });

    expect(mockFetchDocuments).toHaveBeenCalledWith({ page: 2, limit: 20 });
  });

  it('should call fetchDocuments without params when not provided', async () => {
    const mockFetchDocuments = vi.fn().mockResolvedValue(undefined);
    (
      useDocumentStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          documents: [],
          stats: {},
          isLoading: false,
          pagination: { total: 0, page: 1, totalPages: 0 },
          fetchDocuments: mockFetchDocuments,
          fetchStats: vi.fn(),
          createDocument: vi.fn(),
          updateDocument: vi.fn(),
          deleteDocument: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useDocuments());
    await result.current.refresh();

    // The function is called with undefined, not no arguments
    expect(mockFetchDocuments).toHaveBeenCalledWith(undefined);
  });
});
