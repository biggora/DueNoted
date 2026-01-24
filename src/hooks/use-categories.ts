import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { clientLogger } from '@/lib/client-logger';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string;
  isSystem: boolean;
  subscriptionCount?: number;
  documentCount?: number;
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();

      if (data.success) {
        setCategories(data.data);
      } else {
        setError(data.message || 'Failed to fetch categories');
      }
    } catch (err) {
      setError('An error occurred while fetching categories');
      clientLogger.error('Failed to fetch categories', { context: 'useCategories', err });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createCategory = async (payload: { name: string; color: string; icon?: string }) => {
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        setCategories((prev) => [...prev, data.data]);
        toast.success('Category created');
        return data.data;
      } else {
        toast.error(data.message || 'Failed to create category');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to create category', { context: 'useCategories', err });
      return null;
    }
  };

  const updateCategory = async (
    id: string,
    payload: Partial<{ name: string; color: string; icon?: string }>
  ) => {
    try {
      const response = await fetch(`/api/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (data.success) {
        setCategories((prev) => prev.map((c) => (c.id === id ? data.data : c)));
        toast.success('Category updated');
        return data.data;
      } else {
        toast.error(data.message || 'Failed to update category');
        return null;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to update category', { context: 'useCategories', err });
      return null;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      const response = await fetch(`/api/categories/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        setCategories((prev) => prev.filter((c) => c.id !== id));
        toast.success('Category deleted');
        return true;
      } else {
        toast.error(data.message || 'Failed to delete category');
        return false;
      }
    } catch (err) {
      toast.error('An error occurred');
      clientLogger.error('Failed to delete category', { context: 'useCategories', err });
      return false;
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    categories,
    isLoading,
    error,
    refreshCategories: fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}
