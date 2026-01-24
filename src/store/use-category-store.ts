import { create } from 'zustand';
import { Category } from '@/types';
import { toast } from 'sonner';
import { clientLogger } from '@/lib/client-logger';

interface CategoryState {
  categories: Category[];
  isLoading: boolean;
  hasFetched: boolean;
  error: string | null;

  fetchCategories: () => Promise<void>;
  createCategory: (payload: {
    name: string;
    color: string;
    icon?: string | null;
  }) => Promise<Category | null>;
  updateCategory: (
    id: string,
    payload: Partial<{ name: string; color: string; icon?: string | null }>
  ) => Promise<Category | null>;
  deleteCategory: (id: string) => Promise<boolean>;
  reorderCategories: (ids: string[]) => Promise<boolean>;
  createSystemCategory: (payload: {
    name: string;
    color: string;
    icon?: string | null;
  }) => Promise<Category | null>;
  updateSystemCategory: (
    id: string,
    payload: Partial<{ name: string; color: string; icon?: string | null }>
  ) => Promise<Category | null>;
  reorderSystemCategories: (orders: { id: string; sortOrder: number }[]) => Promise<boolean>;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  isLoading: false,
  hasFetched: false,
  error: null,

  fetchCategories: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();

      if (data.success) {
        set({ categories: data.data, hasFetched: true });
      } else {
        set({ error: data.message || 'Failed to fetch categories' });
      }
    } catch (err) {
      set({ error: 'An error occurred while fetching categories' });
      clientLogger.error('Failed to fetch categories', { context: 'useCategoryStore', err });
    } finally {
      set({ isLoading: false });
    }
  },

  createCategory: async (payload) => {
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        set((state) => ({ categories: [...state.categories, data.data] }));
        toast.success('Category created');
        return data.data;
      } else {
        toast.error(data.message || 'Failed to create category');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to create category', { context: 'useCategoryStore', err });
      return null;
    }
  },

  updateCategory: async (id, payload) => {
    try {
      const response = await fetch(`/api/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        set((state) => ({
          categories: state.categories.map((c) => (c.id === id ? data.data : c)),
        }));
        toast.success('Category updated');
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update category');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update category', { context: 'useCategoryStore', err });
      return null;
    }
  },

  deleteCategory: async (id) => {
    try {
      const response = await fetch(`/api/categories/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id),
        }));
        toast.success('Category deleted');
        return true;
      } else {
        toast.error(data.message || 'Failed to delete category');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to delete category', { context: 'useCategoryStore', err });
      return false;
    }
  },

  reorderCategories: async (ids) => {
    // Optimistic update
    const previousCategories = get().categories;
    const reorderedCategories = ids
      .map((id) => previousCategories.find((c) => c.id === id))
      .filter((c): c is Category => !!c);

    // If we have other categories not in the ids list (e.g. system ones if filtered), append them or handle appropriately
    // Assuming ids contains ALL relevant categories to be reordered.

    // For now, let's just update the list order in state if the count matches
    if (reorderedCategories.length === previousCategories.length) {
      set({ categories: reorderedCategories });
    }

    try {
      const response = await fetch('/api/categories/reorder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      const data = await response.json();

      if (data.success) {
        // If server returns sorted list, update state, otherwise we keep optimistic
        // Ideally refetch or rely on success
      } else {
        toast.error(data.message || 'Failed to reorder categories');
        set({ categories: previousCategories }); // Revert
        return false;
      }
      return true;
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to reorder categories', { context: 'useCategoryStore', err });
      set({ categories: previousCategories }); // Revert
      return false;
    }
  },

  createSystemCategory: async (payload) => {
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, isSystem: true }),
      });
      const data = await response.json();

      if (data.success) {
        set((state) => ({ categories: [...state.categories, data.data] }));
        toast.success('System category created');
        return data.data;
      } else {
        toast.error(data.message || 'Failed to create system category');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to create system category', { context: 'useCategoryStore', err });
      return null;
    }
  },

  updateSystemCategory: async (id, payload) => {
    try {
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        set((state) => ({
          categories: state.categories.map((c) => (c.id === id ? data.data : c)),
        }));
        toast.success('System category updated');
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update system category');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update system category', { context: 'useCategoryStore', err });
      return null;
    }
  },

  reorderSystemCategories: async (orders) => {
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orders }),
      });
      const data = await response.json();

      if (!data.success) {
        toast.error(data.message || 'Failed to reorder system categories');
        return false;
      }
      return true;
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to reorder system categories', {
        context: 'useCategoryStore',
        err,
      });
      return false;
    }
  },
}));
