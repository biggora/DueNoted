'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { CategoryForm, CategoryFormValues } from '@/components/forms/category-form';
import { toast } from 'sonner';
import { useCategories, Category } from '@/hooks/use-categories';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { FormModal } from '@/components/shared/form-modal';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { SortableCategoryList } from '@/components/admin/sortable-category-list';

export default function AdminCategoriesPage() {
  const { t } = useLocale();
  useDocumentTitle(t('admin.categories', 'System Categories'));
  const {
    categories,
    isLoading,
    refreshCategories,
    createSystemCategory,
    updateSystemCategory,
    reorderSystemCategories,
    deleteCategory,
  } = useCategories();

  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const systemCategories = categories.filter((c) => c.isSystem);

  useEffect(() => {
    refreshCategories();
  }, [refreshCategories]);

  const handleReorder = async (newCategories: Category[]) => {
    const orders = newCategories.map((cat, index) => ({
      id: cat.id,
      sortOrder: index,
    }));

    const success = await reorderSystemCategories(orders);
    if (!success) {
      refreshCategories(); // Revert on failure
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;

    const success = await deleteCategory(deletingId);
    if (success) {
      toast.success(t('admin.toasts.categoryDeleted', 'Category deleted successfully'));
    }
    setDeletingId(null);
  };

  const confirmDelete = (categoryId: string) => {
    setDeletingId(categoryId);
  };

  const handleCreateCategory = async (values: CategoryFormValues) => {
    setIsSubmitting(true);
    const result = await createSystemCategory(values);
    if (result) {
      toast.success(t('admin.toasts.categoryCreated', 'System category created successfully'));
      setIsDialogOpen(false);
    }
    setIsSubmitting(false);
  };

  const handleUpdateCategory = async (values: CategoryFormValues) => {
    if (!selectedCategory) return;
    setIsSubmitting(true);
    const result = await updateSystemCategory(selectedCategory.id, values);
    if (result) {
      toast.success(t('admin.toasts.categoryUpdated', 'Category updated successfully'));
      setIsDialogOpen(false);
      setSelectedCategory(null);
    }
    setIsSubmitting(false);
  };

  const handleEditClick = (category: Category) => {
    setSelectedCategory(category);
    setIsDialogOpen(true);
  };

  const handleAddClick = () => {
    setSelectedCategory(null);
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedCategory(null);
  };

  const filteredCategories = systemCategories.filter((cat) =>
    cat.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('admin.categories', 'Admin - System Categories')}</h1>
        <p className="text-muted-foreground">
          {t('admin.manageCategories', 'Manage global system categories')}
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{t('admin.categoriesTitle', 'System Categories')}</CardTitle>
            <Button onClick={handleAddClick}>
              <Plus className="h-4 w-4 mr-2" />
              {t('admin.addCategory', 'Add Category')}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-6">
            <div className="relative flex-1 max-w-sm">
              <Plus className="hidden" /> {/* Spacer */}
              <input
                type="text"
                placeholder={t('actions.search', 'Search...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none transition-all"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />
              ))}
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
              {t('common.noFound', 'No items found')}
            </div>
          ) : (
            <SortableCategoryList
              categories={filteredCategories}
              onReorder={handleReorder}
              onEdit={handleEditClick}
              onDelete={confirmDelete}
            />
          )}
        </CardContent>
      </Card>

      <FormModal
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        title={
          selectedCategory
            ? t('admin.editCategory', 'Edit Category')
            : t('admin.createCategory', 'Create Category')
        }
        description={
          selectedCategory
            ? t('admin.editCategoryDesc', 'Update system category information.')
            : t('admin.createCategoryDesc', 'Create a new system category.')
        }
      >
        <CategoryForm
          initialValues={
            selectedCategory
              ? {
                  name: selectedCategory.name,
                  color: selectedCategory.color,
                  icon: selectedCategory.icon || '',
                }
              : undefined
          }
          onSubmit={selectedCategory ? handleUpdateCategory : handleCreateCategory}
          onCancel={handleDialogClose}
          isLoading={isSubmitting}
        />
      </FormModal>

      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDelete}
        title={t('actions.confirm', 'Confirm Action')}
        description={t(
          'admin.deleteCategoryConfirm',
          'Are you sure you want to delete this system category?'
        )}
        variant="destructive"
      />
    </div>
  );
}
