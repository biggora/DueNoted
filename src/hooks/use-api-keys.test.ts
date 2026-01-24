/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useApiKeys } from './use-api-keys';
import { useApiKeysStore } from '@/store/use-api-keys-store';

// Mock the store
vi.mock('@/store/use-api-keys-store', () => ({
  useApiKeysStore: vi.fn((selector) => {
    const mockState = {
      keys: [{ id: '1', name: 'Test Key', key: 'sk_test_123', createdAt: new Date() }],
      isLoading: false,
      error: null,
      fetchKeys: vi.fn(),
      createKey: vi.fn(),
      deleteKey: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useApiKeys', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return API keys from store', () => {
    const { result } = renderHook(() => useApiKeys());

    expect(result.current.keys).toEqual([
      { id: '1', name: 'Test Key', key: 'sk_test_123', createdAt: expect.any(Date) },
    ]);
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useApiKeys());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return error state', () => {
    const { result } = renderHook(() => useApiKeys());

    expect(result.current.error).toBeNull();
  });

  it('should provide fetchKeys function', () => {
    const { result } = renderHook(() => useApiKeys());

    expect(result.current.fetchKeys).toBeDefined();
    expect(typeof result.current.fetchKeys).toBe('function');
  });

  it('should provide createKey function', () => {
    const { result } = renderHook(() => useApiKeys());

    expect(result.current.createKey).toBeDefined();
    expect(typeof result.current.createKey).toBe('function');
  });

  it('should provide deleteKey function', () => {
    const { result } = renderHook(() => useApiKeys());

    expect(result.current.deleteKey).toBeDefined();
    expect(typeof result.current.deleteKey).toBe('function');
  });

  it('should call fetchKeys when invoked', () => {
    const mockFetchKeys = vi.fn();
    (
      useApiKeysStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          keys: [],
          isLoading: false,
          error: null,
          fetchKeys: mockFetchKeys,
          createKey: vi.fn(),
          deleteKey: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useApiKeys());
    result.current.fetchKeys();

    expect(mockFetchKeys).toHaveBeenCalled();
  });
});
