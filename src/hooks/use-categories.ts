'use client';

import { useCategoryStore } from '@/store/use-category-store';
import { useCallback, useEffect } from 'react';

export { type Category } from '@/types';

export function useCategories() {
  const categories = useCategoryStore((state) => state.categories);
  const isLoading = useCategoryStore((state) => state.isLoading);
  const hasFetched = useCategoryStore((state) => state.hasFetched);
  const error = useCategoryStore((state) => state.error);

  const fetchCategories = useCategoryStore((state) => state.fetchCategories);
  const createCategory = useCategoryStore((state) => state.createCategory);
  const updateCategory = useCategoryStore((state) => state.updateCategory);
  const deleteCategory = useCategoryStore((state) => state.deleteCategory);
  const reorderCategories = useCategoryStore((state) => state.reorderCategories);
  const createSystemCategory = useCategoryStore((state) => state.createSystemCategory);
  const updateSystemCategory = useCategoryStore((state) => state.updateSystemCategory);
  const reorderSystemCategories = useCategoryStore((state) => state.reorderSystemCategories);

  const refreshCategories = useCallback(async () => {
    return await fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    if (!hasFetched && !isLoading && !error) {
      fetchCategories();
    }
  }, [hasFetched, isLoading, error, fetchCategories]);

  return {
    categories,
    isLoading,
    hasFetched,
    error,
    refreshCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    createSystemCategory,
    updateSystemCategory,
    reorderSystemCategories,
  };
}
