'use client';

import { useState, useMemo } from 'react';
import { useCategories, Category } from '@/hooks/use-categories';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Pencil, Trash2, Lock, Loader2, Folder, Shield, FolderOpen } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { CategoryForm } from '@/components/forms/category-form';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { FormModal } from '@/components/shared/form-modal';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { EmptyState } from '@/components/shared/empty-state';

export default function CategoriesPage() {
  const { t } = useLocale();
  useDocumentTitle(t('categories.title'));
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
    <div className="space-y-6 md:space-y-8">
      {/* Header */}
      <PageHeader title={t('categories.title')} description={t('categories.subtitle')}>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          {t('categories.addCategory')}
        </Button>
      </PageHeader>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
        <StatCard
          label={t('categories.total', 'Total Categories')}
          value={stats.total}
          icon={FolderOpen}
          iconColorClass="text-blue-600 dark:text-blue-400"
          iconBgClass="bg-blue-100 dark:bg-blue-900/30"
        />
        <StatCard
          label={t('categories.systemCategories', 'System Categories')}
          value={stats.systemCategories}
          icon={Shield}
          iconColorClass="text-purple-600 dark:text-purple-400"
          iconBgClass="bg-purple-100 dark:bg-purple-900/30"
        />
        <StatCard
          label={t('categories.customCategories', 'Custom Categories')}
          value={stats.customCategories}
          icon={Folder}
          iconColorClass="text-teal-600 dark:text-teal-400"
          iconBgClass="bg-teal-100 dark:bg-teal-900/30"
        />
      </div>

      {/* Main Content Card */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm md:rounded-2xl">
        <div className="border-b border-border px-4 py-4 sm:px-6 sm:py-5">
          <h2 className="text-xl font-bold text-foreground">
            {t('categories.allCategories', 'All Categories')}
          </h2>
        </div>

        <div className="p-4 sm:p-6">
          {isLoading && categories.length === 0 ? (
            <div className="flex items-center justify-center p-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : categories.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
              {categories.map((category) => (
                <Card
                  key={category.id}
                  className="hover:shadow-lg hover:-translate-y-1 transition-all group border-border cursor-default"
                >
                  <CardContent className="p-4 sm:p-5">
                    {/* Header */}
                    <div className="flex items-start gap-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                          style={{ backgroundColor: `${category.color}20`, color: category.color }}
                        >
                          <span className="text-lg font-semibold">
                            {category.icon || category.name[0].toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="line-clamp-1 text-base font-semibold text-foreground sm:text-lg">
                              {t(`categories.names.${category.name.toLowerCase()}`, category.name)}
                            </h3>
                            <span className="max-w-24 text-right text-[11px] leading-4 font-medium text-muted-foreground">
                              {category.subscriptionCount || 0}{' '}
                              {t('common.subscriptions', 'subscriptions')}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            {category.isSystem ? (
                              <Badge
                                variant="secondary"
                                className="h-5 bg-muted px-1.5 text-[10px] font-medium uppercase tracking-wide text-foreground/80"
                              >
                                <Lock className="mr-1 h-3 w-3 opacity-60" />
                                {t('categories.system')}
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="h-5 border-border px-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
                              >
                                {t('categories.custom', 'Custom')}
                              </Badge>
                            )}
                            <div
                              className="h-1.5 w-1.5 rounded-full opacity-70"
                              style={{ backgroundColor: category.color }}
                            />
                          </div>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {category.isSystem
                              ? t('categories.standardDesc')
                              : t('categories.privateDesc')}
                          </p>
                        </div>
                      </div>

                      {!category.isSystem ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="-mr-2 size-11 text-muted-foreground hover:text-foreground"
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
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              title={t('categories.noCategories', 'No categories yet')}
              description={t(
                'categories.noCategoriesDesc',
                'Create categories to organize your subscriptions.'
              )}
              icon={Folder}
              action={
                <Button onClick={() => setIsCreateOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  {t('categories.createFirst', 'Create your first category')}
                </Button>
              }
            />
          )}
        </div>
      </div>

      <FormModal
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        title={t('categories.createCategory')}
      >
        <CategoryForm onSubmit={handleCreate} onCancel={() => setIsCreateOpen(false)} />
      </FormModal>

      <FormModal
        open={!!editingCategory}
        onOpenChange={(open) => !open && setEditingCategory(null)}
        title={t('categories.editCategory')}
      >
        <CategoryForm
          initialValues={editingCategory || {}}
          onSubmit={handleUpdate}
          onCancel={() => setEditingCategory(null)}
        />
      </FormModal>

      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDelete}
        title={t('categories.deleteQuestion')}
        description={t('categories.deleteConfirm')}
        confirmText={t('actions.delete')}
        variant="destructive"
      />
    </div>
  );
}
