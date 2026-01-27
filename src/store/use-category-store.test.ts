import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useCategoryStore } from './use-category-store';
import { toast } from 'sonner';
import { Category } from '@/types';

// Mock dependencies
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

describe('useCategoryStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useCategoryStore.setState({
      categories: [],
      isLoading: false,
      hasFetched: false,
      error: null,
    });
  });

  it('should have initial state', () => {
    const state = useCategoryStore.getState();
    expect(state.categories).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.hasFetched).toBe(false);
    expect(state.error).toBeNull();
  });

  it('should fetch categories successfully', async () => {
    const mockCategories = [{ id: '1', name: 'Standard' }] as Category[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockCategories }),
    });

    await useCategoryStore.getState().fetchCategories();

    expect(useCategoryStore.getState().categories).toEqual(mockCategories);
    expect(useCategoryStore.getState().hasFetched).toBe(true);
    expect(useCategoryStore.getState().isLoading).toBe(false);
  });

  it('should handle fetch categories failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Fetch failed' }),
    });

    await useCategoryStore.getState().fetchCategories();

    expect(useCategoryStore.getState().error).toBe('Fetch failed');
    expect(useCategoryStore.getState().isLoading).toBe(false);
  });

  it('should create category successfully', async () => {
    const newCategory = { id: '2', name: 'New Cat', color: '#ff0000' } as Category;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: newCategory }),
    });

    const result = await useCategoryStore
      .getState()
      .createCategory({ name: 'New Cat', color: '#ff0000' });

    expect(result).toEqual(newCategory);
    expect(useCategoryStore.getState().categories).toContainEqual(newCategory);
    expect(toast.success).toHaveBeenCalledWith('Category created');
  });

  it('should update category successfully', async () => {
    const initialCategories = [{ id: '1', name: 'Old Name', color: '#000' }] as Category[];
    useCategoryStore.setState({ categories: initialCategories });

    const updatedCategory = { id: '1', name: 'New Name', color: '#000' } as Category;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: updatedCategory }),
    });

    await useCategoryStore.getState().updateCategory('1', { name: 'New Name' });

    expect(useCategoryStore.getState().categories[0].name).toBe('New Name');
    expect(toast.success).toHaveBeenCalledWith('Category updated');
  });

  it('should delete category successfully', async () => {
    const initialCategories = [
      { id: '1', name: 'Cat 1' },
      { id: '2', name: 'Cat 2' },
    ] as Category[];
    useCategoryStore.setState({ categories: initialCategories });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useCategoryStore.getState().deleteCategory('1');

    expect(success).toBe(true);
    expect(useCategoryStore.getState().categories.length).toBe(1);
    expect(useCategoryStore.getState().categories[0].id).toBe('2');
    expect(toast.success).toHaveBeenCalledWith('Category deleted');
  });

  it('should reorder categories optimistically', async () => {
    const initialCategories = [
      { id: '1', name: 'Cat 1' },
      { id: '2', name: 'Cat 2' },
    ] as Category[];
    useCategoryStore.setState({ categories: initialCategories });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useCategoryStore.getState().reorderCategories(['2', '1']);

    expect(success).toBe(true);
    expect(useCategoryStore.getState().categories[0].id).toBe('2');
    expect(useCategoryStore.getState().categories[1].id).toBe('1');
  });

  it('should revert reorder on failure', async () => {
    const initialCategories = [
      { id: '1', name: 'Cat 1' },
      { id: '2', name: 'Cat 2' },
    ] as Category[];
    useCategoryStore.setState({ categories: initialCategories });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Reorder failed' }),
    });

    const success = await useCategoryStore.getState().reorderCategories(['2', '1']);

    expect(success).toBe(false);
    expect(useCategoryStore.getState().categories[0].id).toBe('1');
    expect(toast.error).toHaveBeenCalledWith('Reorder failed');
  });

  it('should handle reorder exception', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));
    const success = await useCategoryStore.getState().reorderCategories(['2', '1']);
    expect(success).toBe(false);
    expect(toast.error).toHaveBeenCalledWith('An error occurred');
  });

  it('should create system category successfully', async () => {
    const newCategory = { id: 'sys-1', name: 'System', color: '#000', isSystem: true } as Category;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: newCategory }),
    });

    const result = await useCategoryStore
      .getState()
      .createSystemCategory({ name: 'System', color: '#000' });
    expect(result).toEqual(newCategory);
    expect(toast.success).toHaveBeenCalledWith('System category created');
  });

  it('should handle create system category failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Failed' }),
    });

    const result = await useCategoryStore
      .getState()
      .createSystemCategory({ name: 'System', color: '#000' });
    expect(result).toBeNull();
    expect(toast.error).toHaveBeenCalledWith('Failed');
  });

  it('should update system category successfully', async () => {
    const updatedCategory = { id: 'sys-1', name: 'Updated System' } as Category;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: updatedCategory }),
    });

    const result = await useCategoryStore
      .getState()
      .updateSystemCategory('sys-1', { name: 'Updated System' });
    expect(result).toEqual(updatedCategory);
    expect(toast.success).toHaveBeenCalledWith('System category updated');
  });

  it('should reorder system categories successfully', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useCategoryStore
      .getState()
      .reorderSystemCategories([{ id: '1', sortOrder: 1 }]);
    expect(success).toBe(true);
  });

  it('should handle reorder system categories failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed'));
    const success = await useCategoryStore.getState().reorderSystemCategories([]);
    expect(success).toBe(false);
    expect(toast.error).toHaveBeenCalledWith('An error occurred');
  });

  it('should handle fetch categories exception', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed'));
    await useCategoryStore.getState().fetchCategories();
    expect(useCategoryStore.getState().error).toBe('An error occurred while fetching categories');
  });

  it('should handle create category exception', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed'));
    const result = await useCategoryStore.getState().createCategory({ name: 'X', color: 'Y' });
    expect(result).toBeNull();
    expect(toast.error).toHaveBeenCalledWith('An error occurred');
  });

  it('should handle update category failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Fail' }),
    });
    const result = await useCategoryStore.getState().updateCategory('1', {});
    expect(result).toBeNull();
  });

  it('should handle delete category exception', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed'));
    const success = await useCategoryStore.getState().deleteCategory('1');
    expect(success).toBe(false);
  });
});
