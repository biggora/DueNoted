'use client';

import { useState } from 'react';
import { useCategories, Category } from '@/hooks/use-categories';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Plus, Pencil, Trash2, Lock, Loader2 } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { CategoryForm } from '@/components/forms/category-form';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function CategoriesPage() {
  const { t } = useLocale();
  const { categories, isLoading, createCategory, updateCategory, deleteCategory } = useCategories();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleCreate = async (values: { name: string; color: string; icon?: string | null }) => {
    const result = await createCategory({ ...values, icon: values.icon || undefined });
    if (result) setIsCreateOpen(false);
  };

  const handleUpdate = async (values: { name: string; color: string; icon?: string | null }) => {
    if (!editingCategory) return;
    const result = await updateCategory(editingCategory.id, {
      ...values,
      icon: values.icon || undefined,
    });
    if (result) setEditingCategory(null);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    await deleteCategory(deletingId);
    setDeletingId(null);
  };

  if (isLoading && categories.length === 0) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('categories.title')}</h1>
          <p className="text-muted-foreground">{t('categories.subtitle')}</p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="w-full md:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              {t('categories.addCategory')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{t('categories.createCategory')}</DialogTitle>
            </DialogHeader>
            <CategoryForm onSubmit={handleCreate} onCancel={() => setIsCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((category) => (
          <Card
            key={category.id}
            className="relative group overflow-hidden border-2 transition-all hover:shadow-md"
          >
            <div
              className="absolute top-0 left-0 w-full h-1"
              style={{ backgroundColor: category.color }}
            />
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <div className="flex items-center gap-3">
                <div
                  className="flex items-center justify-center w-10 h-10 rounded-xl text-xl shadow-sm"
                  style={{ backgroundColor: `${category.color}20`, color: category.color }}
                >
                  {category.icon || category.name[0]}
                </div>
                <CardTitle className="text-lg font-semibold">
                  {t(`categories.names.${category.name.toLowerCase()}`, category.name)}
                </CardTitle>
              </div>

              {!category.isSystem ? (
                <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                    onClick={() => setEditingCategory(category)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeletingId(category.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <Badge
                  variant="secondary"
                  className="font-normal text-[10px] uppercase tracking-wider h-5"
                >
                  <Lock className="w-3 h-3 mr-1 opacity-60" />
                  {t('categories.system')}
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                {category.isSystem ? t('categories.standardDesc') : t('categories.privateDesc')}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingCategory} onOpenChange={(open) => !open && setEditingCategory(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t('categories.editCategory')}</DialogTitle>
          </DialogHeader>
          <CategoryForm
            initialValues={editingCategory || {}}
            onSubmit={handleUpdate}
            onCancel={() => setEditingCategory(null)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('categories.deleteQuestion')}</AlertDialogTitle>
            <AlertDialogDescription>{t('categories.deleteConfirm')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('actions.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
