'use client';

import { useState, useMemo } from 'react';
import { useCategories, Category } from '@/hooks/use-categories';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Pencil, Trash2, Lock, Loader2, Folder, Shield, FolderOpen } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';

export default function CategoriesPage() {
  const { t } = useLocale();
  const { categories, isLoading, createCategory, updateCategory, deleteCategory } = useCategories();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Calculate stats
  const stats = useMemo(() => {
    const total = categories.length;
    const systemCategories = categories.filter((c) => c.isSystem).length;
    const customCategories = categories.filter((c) => !c.isSystem).length;
    return { total, systemCategories, customCategories };
  }, [categories]);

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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{t('categories.title')}</h1>
          <p className="text-muted-foreground mt-1">{t('categories.subtitle')}</p>
        </div>

        <Button onClick={() => setIsCreateOpen(true)} className="w-full md:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          {t('categories.addCategory')}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <FolderOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats.total}</div>
          <div className="text-sm text-muted-foreground">
            {t('categories.total', 'Total Categories')}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
              <Shield className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats.systemCategories}</div>
          <div className="text-sm text-muted-foreground">
            {t('categories.systemCategories', 'System Categories')}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-teal-100 dark:bg-teal-900/30 rounded-xl flex items-center justify-center">
              <Folder className="h-6 w-6 text-teal-600 dark:text-teal-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats.customCategories}</div>
          <div className="text-sm text-muted-foreground">
            {t('categories.customCategories', 'Custom Categories')}
          </div>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="px-6 py-5 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            {t('categories.allCategories', 'All Categories')}
          </h2>
        </div>

        <div className="p-6">
          {isLoading && categories.length === 0 ? (
            <div className="flex items-center justify-center p-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : categories.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((category) => (
                <Card
                  key={category.id}
                  className="hover:shadow-lg hover:-translate-y-1 transition-all group border-border cursor-default"
                >
                  <CardContent className="p-6">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3 flex-1">
                        <div
                          className="flex items-center justify-center w-12 h-12 rounded-xl shadow-sm transition-transform group-hover:scale-110"
                          style={{ backgroundColor: `${category.color}20`, color: category.color }}
                        >
                          <span className="text-xl font-semibold">
                            {category.icon || category.name[0].toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-foreground text-lg mb-1 line-clamp-1">
                            {t(`categories.names.${category.name.toLowerCase()}`, category.name)}
                          </h3>
                          <div className="flex items-center gap-2">
                            {category.isSystem ? (
                              <Badge
                                variant="secondary"
                                className="font-normal text-[10px] uppercase tracking-wider h-5"
                              >
                                <Lock className="w-3 h-3 mr-1 opacity-60" />
                                {t('categories.system')}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="font-normal text-xs">
                                {t('categories.custom', 'Custom')}
                              </Badge>
                            )}
                            <span className="text-xs text-muted-foreground ml-1">
                              {category.subscriptionCount || 0}{' '}
                              {t('common.subscriptions', 'subscriptions')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {!category.isSystem ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 -mr-2 text-muted-foreground hover:text-foreground"
                            >
                              <MoreHorizontal className="w-5 h-5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditingCategory(category)}>
                              <Pencil className="w-4 h-4 mr-2" />
                              {t('actions.edit')}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingId(category.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              {t('actions.delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <p className="text-xs text-muted-foreground">
                        {category.isSystem
                          ? t('categories.standardDesc')
                          : t('categories.privateDesc')}
                      </p>
                      <div
                        className="w-3 h-3 rounded-full transition-transform group-hover:scale-125"
                        style={{ backgroundColor: category.color }}
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <Folder className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {t('categories.noCategories', 'No categories yet')}
              </h3>
              <p className="text-muted-foreground mb-6">
                {t(
                  'categories.noCategoriesDesc',
                  'Create categories to organize your subscriptions.'
                )}
              </p>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                {t('categories.createFirst', 'Create your first category')}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t('categories.createCategory')}</DialogTitle>
          </DialogHeader>
          <CategoryForm onSubmit={handleCreate} onCancel={() => setIsCreateOpen(false)} />
        </DialogContent>
      </Dialog>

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
