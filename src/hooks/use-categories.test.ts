/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useCategories } from './use-categories';
import { useCategoryStore } from '@/store/use-category-store';

// Mock the store
vi.mock('@/store/use-category-store', () => ({
  useCategoryStore: vi.fn((selector) => {
    const mockState = {
      categories: [{ id: '1', name: 'Test Category', icon: 'folder', color: '#FF0000' }],
      isLoading: false,
      hasFetched: true,
      error: null,
      fetchCategories: vi.fn(),
      createCategory: vi.fn(),
      updateCategory: vi.fn(),
      deleteCategory: vi.fn(),
      reorderCategories: vi.fn(),
      createSystemCategory: vi.fn(),
      updateSystemCategory: vi.fn(),
      reorderSystemCategories: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useCategories', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return categories from store', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.categories).toEqual([
      { id: '1', name: 'Test Category', icon: 'folder', color: '#FF0000' },
    ]);
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return hasFetched state', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.hasFetched).toBe(true);
  });

  it('should return error state', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.error).toBeNull();
  });

  it('should provide refreshCategories function', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.refreshCategories).toBeDefined();
    expect(typeof result.current.refreshCategories).toBe('function');
  });

  it('should provide createCategory function', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.createCategory).toBeDefined();
    expect(typeof result.current.createCategory).toBe('function');
  });

  it('should provide updateCategory function', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.updateCategory).toBeDefined();
    expect(typeof result.current.updateCategory).toBe('function');
  });

  it('should provide deleteCategory function', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.deleteCategory).toBeDefined();
    expect(typeof result.current.deleteCategory).toBe('function');
  });

  it('should provide reorderCategories function', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.reorderCategories).toBeDefined();
    expect(typeof result.current.reorderCategories).toBe('function');
  });

  it('should provide createSystemCategory function', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.createSystemCategory).toBeDefined();
    expect(typeof result.current.createSystemCategory).toBe('function');
  });

  it('should provide updateSystemCategory function', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.updateSystemCategory).toBeDefined();
    expect(typeof result.current.updateSystemCategory).toBe('function');
  });

  it('should provide reorderSystemCategories function', () => {
    const { result } = renderHook(() => useCategories());

    expect(result.current.reorderSystemCategories).toBeDefined();
    expect(typeof result.current.reorderSystemCategories).toBe('function');
  });

  it('should call fetchCategories on mount when not fetched', () => {
    const mockFetchCategories = vi.fn();
    (
      useCategoryStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          categories: [],
          isLoading: false,
          hasFetched: false,
          error: null,
          fetchCategories: mockFetchCategories,
          createCategory: vi.fn(),
          updateCategory: vi.fn(),
          deleteCategory: vi.fn(),
          reorderCategories: vi.fn(),
          createSystemCategory: vi.fn(),
          updateSystemCategory: vi.fn(),
          reorderSystemCategories: vi.fn(),
        });
      }
    });

    renderHook(() => useCategories());

    expect(mockFetchCategories).toHaveBeenCalled();
  });

  it('should not call fetchCategories on mount when already fetched', () => {
    const mockFetchCategories = vi.fn();
    (
      useCategoryStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          categories: [],
          isLoading: false,
          hasFetched: true,
          error: null,
          fetchCategories: mockFetchCategories,
          createCategory: vi.fn(),
          updateCategory: vi.fn(),
          deleteCategory: vi.fn(),
          reorderCategories: vi.fn(),
          createSystemCategory: vi.fn(),
          updateSystemCategory: vi.fn(),
          reorderSystemCategories: vi.fn(),
        });
      }
    });

    renderHook(() => useCategories());

    expect(mockFetchCategories).not.toHaveBeenCalled();
  });

  it('should call fetchCategories when refreshCategories is invoked', async () => {
    const mockFetchCategories = vi.fn().mockResolvedValue(undefined);
    (
      useCategoryStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          categories: [],
          isLoading: false,
          hasFetched: true,
          error: null,
          fetchCategories: mockFetchCategories,
          createCategory: vi.fn(),
          updateCategory: vi.fn(),
          deleteCategory: vi.fn(),
          reorderCategories: vi.fn(),
          createSystemCategory: vi.fn(),
          updateSystemCategory: vi.fn(),
          reorderSystemCategories: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useCategories());
    await result.current.refreshCategories();

    expect(mockFetchCategories).toHaveBeenCalled();
  });
});
