'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, Search, Plus, MoreVertical, Trash2, Edit } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CategoryForm, CategoryFormValues } from '@/components/forms/category-form';
import { toast } from 'sonner';

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string | undefined;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

import { useLocale } from '@/providers/locale-provider';

export default function AdminCategoriesPage() {
  const { t } = useLocale();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();
      if (data.success) {
        setCategories(data.data.filter((cat: Category) => cat.isSystem));
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleDelete = async (categoryId: string) => {
    if (
      !confirm(
        t('admin.deleteCategoryConfirm', 'Are you sure you want to delete this system category?')
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/categories/${categoryId}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('admin.toasts.categoryDeleted', 'Category deleted successfully'));
        fetchCategories();
      } else {
        toast.error(
          data.message || t('admin.toasts.failedDeleteCategory', 'Failed to delete category')
        );
      }
    } catch (error) {
      console.error('Failed to delete category:', error);
      toast.error(t('admin.toasts.failedDeleteCategory', 'Failed to delete category'));
    }
  };

  const handleCreateCategory = async (values: CategoryFormValues) => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, isSystem: true }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('admin.toasts.categoryCreated', 'System category created successfully'));
        setIsDialogOpen(false);
        fetchCategories();
      } else {
        toast.error(
          data.message || t('admin.toasts.failedCreateCategory', 'Failed to create category')
        );
      }
    } catch (error) {
      console.error('Failed to create category:', error);
      toast.error(t('admin.toasts.failedCreateCategory', 'Failed to create category'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateCategory = async (values: CategoryFormValues) => {
    if (!selectedCategory) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/admin/categories/${selectedCategory.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('admin.toasts.categoryUpdated', 'Category updated successfully'));
        setIsDialogOpen(false);
        setSelectedCategory(null);
        fetchCategories();
      } else {
        toast.error(
          data.message || t('admin.toasts.failedUpdateCategory', 'Failed to update category')
        );
      }
    } catch (error) {
      console.error('Failed to update category:', error);
      toast.error(t('admin.toasts.failedUpdateCategory', 'Failed to update category'));
    } finally {
      setIsSubmitting(false);
    }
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

  const filteredCategories = categories.filter((cat) =>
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
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('admin.searchCategories', 'Search categories...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                {t('admin.noCategories', 'No system categories found')}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('admin.table.icon', 'Icon')}</TableHead>
                      <TableHead>{t('admin.table.name', 'Name')}</TableHead>
                      <TableHead>{t('admin.table.color', 'Color')}</TableHead>
                      <TableHead>{t('admin.table.created', 'Created')}</TableHead>
                      <TableHead className="text-right">
                        {t('admin.table.actions', 'Actions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCategories.map((category) => (
                      <TableRow key={category.id}>
                        <TableCell className="text-2xl">{category.icon || '📁'}</TableCell>
                        <TableCell className="font-medium">
                          {t(`categories.names.${category.name.toLowerCase()}`, category.name)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-4 h-4 rounded-full border border-border"
                              style={{ backgroundColor: category.color }}
                            />
                            <span className="text-sm text-muted-foreground">{category.color}</span>
                          </div>
                        </TableCell>
                        <TableCell>{new Date(category.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEditClick(category)}>
                                <Edit className="h-4 w-4 mr-2" />
                                {t('actions.edit', 'Edit')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDelete(category.id)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                {t('actions.delete', 'Delete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedCategory
                ? t('admin.editCategory', 'Edit Category')
                : t('admin.createCategory', 'Create Category')}
            </DialogTitle>
            <DialogDescription>
              {selectedCategory
                ? t('admin.editCategoryDesc', 'Update system category information.')
                : t('admin.createCategoryDesc', 'Create a new system category.')}
            </DialogDescription>
          </DialogHeader>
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
        </DialogContent>
      </Dialog>
    </div>
  );
}
