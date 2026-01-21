'use client';

import { useState, useEffect } from 'react';
import { useSubscriptions, Subscription } from '@/hooks/use-subscriptions';
import { useCategories, Category } from '@/hooks/use-categories';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import {
  Plus,
  Search,
  Repeat,
  DollarSign,
  Calendar,
  LayoutGrid,
  List as ListIcon,
  Loader2,
  PauseCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { SubscriptionForm } from '@/components/forms/subscription-form';
import type { SubscriptionFormValues } from '@/components/forms/subscription-form';
import { SubscriptionCard } from '@/components/shared/subscription-card';
import { Input } from '@/components/ui/input';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState } from '@/components/shared/empty-state';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import { DEFAULT_CURRENCY, ITEMS_PER_PAGE } from '@/lib/constants';

export function SubscriptionsContent() {
  const { t } = useLocale();
  const {
    subscriptions,
    stats,
    isLoading,
    page,
    totalPages,
    total,
    refresh,
    createSubscription,
    updateSubscription,
    deleteSubscription,
  } = useSubscriptions();

  const { categories } = useCategories();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [categoryId, setCategoryId] = useState<string>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  // Server-side filtering and pagination
  useEffect(() => {
    refresh({
      page: 1, // Reset to page 1 on filter change
      search: debouncedSearch,
      categoryId: categoryId === 'all' ? undefined : categoryId,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, categoryId]);

  const handlePageChange = (newPage: number) => {
    refresh({
      page: newPage,
      search: debouncedSearch,
      categoryId: categoryId === 'all' ? undefined : categoryId,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCreate = () => {
    setEditingSubscription(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (sub: Subscription) => {
    setEditingSubscription(sub);
    setIsFormOpen(true);
  };

  const handleSubmit = async (values: SubscriptionFormValues) => {
    const payload: Partial<Subscription> = {
      ...values,
      amount: parseFloat(values.amount),
      startDate: values.startDate.toISOString(),
    };
    if (editingSubscription) {
      const result = await updateSubscription(editingSubscription.id, payload);
      if (result) setIsFormOpen(false);
    } else {
      const result = await createSubscription(payload);
      if (result) setIsFormOpen(false);
    }
  };

  const handleDelete = async () => {
    if (deletingId) {
      await deleteSubscription(deletingId);
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {t('subscriptions.title', 'Subscriptions')}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t('subscriptions.subtitle', 'Manage all your recurring subscriptions')}
          </p>
        </div>

        <Button onClick={handleOpenCreate} className="w-full md:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          <span className="md:hidden">{t('actions.add', 'Add')}</span>
          <span className="hidden md:inline">{t('subscriptions.add', 'Add Subscription')}</span>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-teal-100 dark:bg-teal-900/30 rounded-xl flex items-center justify-center">
              <Repeat className="h-6 w-6 text-teal-600 dark:text-teal-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats?.activeCount || 0}</div>
          <div className="text-sm text-muted-foreground">
            {t('subscriptions.activeServices', 'Active Subscriptions')}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
              <PauseCircle className="h-6 w-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats?.inactiveCount || 0}</div>
          <div className="text-sm text-muted-foreground">
            {t('subscriptions.inactiveServices', 'Inactive Subscriptions')}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">
            <CurrencyDisplay amount={stats?.monthlyTotal || 0} currency={DEFAULT_CURRENCY} />
          </div>
          <div className="text-sm text-muted-foreground">
            {t('subscriptions.monthlyAvg', 'Monthly Total')}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
              <Calendar className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">
            <CurrencyDisplay amount={stats?.yearlyTotal || 0} currency={DEFAULT_CURRENCY} />
          </div>
          <div className="text-sm text-muted-foreground">
            {t('subscriptions.yearlyProjection', 'Yearly Total')}
          </div>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="px-6 py-5 border-b border-border flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="flex flex-col text-center md:text-left">
            <h2 className="text-xl font-bold text-foreground">
              {t('subscriptions.all', 'All Subscriptions')}
            </h2>
            {subscriptions.length > 0 && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {t('common.showing', 'Showing')} {(page - 1) * ITEMS_PER_PAGE + 1}-
                {Math.min(page * ITEMS_PER_PAGE, total)} {t('common.of', 'of')} {total}
              </p>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder={t('actions.search', 'Search...')}
                className="pl-10 w-full md:w-64 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full md:w-[180px] bg-background">
                <SelectValue placeholder={t('subscriptions.category', 'Category')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t('subscriptions.allCategories', 'All Categories')}
                </SelectItem>
                {categories.map((cat: Category) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.isSystem
                      ? t(`categories.names.${cat.name.toLowerCase()}`, cat.name)
                      : cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex bg-background rounded-lg p-1 shadow-sm border border-border">
              <Button
                variant={view === 'grid' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-8 w-8 rounded-md"
                onClick={() => setView('grid')}
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
              <Button
                variant={view === 'list' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-8 w-8 rounded-md"
                onClick={() => setView('list')}
              >
                <ListIcon className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="flex items-center justify-center p-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : subscriptions.length > 0 ? (
            <>
              <div
                className={cn(
                  'grid gap-6',
                  view === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                )}
              >
                {subscriptions.map((sub) => (
                  <SubscriptionCard
                    key={sub.id}
                    subscription={sub}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingId}
                  />
                ))}
              </div>
              <PaginationControls
                currentPage={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                isLoading={isLoading}
              />
            </>
          ) : (
            <EmptyState
              title={t('subscriptions.noFound', 'No subscriptions found')}
              description={
                search || categoryId !== 'all'
                  ? t('subscriptions.adjustFilters', 'Try adjusting your filters.')
                  : t('subscriptions.noActive', "You haven't added any subscriptions yet.")
              }
              action={
                !(search || categoryId !== 'all') && (
                  <Button onClick={handleOpenCreate}>
                    {t('subscriptions.addFirst', 'Add your first subscription')}
                  </Button>
                )
              }
            />
          )}
        </div>
      </div>

      {/* Modals */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {editingSubscription
                ? t('subscriptions.edit', 'Edit Subscription')
                : t('subscriptions.add', 'Add Subscription')}
            </DialogTitle>
            <DialogDescription>
              {t('subscriptions.formDescription', 'Enter the details of your subscription.')}
            </DialogDescription>
          </DialogHeader>
          <SubscriptionForm
            initialValues={editingSubscription}
            onSubmit={handleSubmit}
            onCancel={() => setIsFormOpen(false)}
            isLoading={isLoading}
          />
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDelete}
        title={t('subscriptions.delete', 'Delete Subscription')}
        description={t(
          'subscriptions.deleteConfirm',
          'Are you sure you want to delete this subscription? This will stop tracking its payments.'
        )}
      />
    </div>
  );
}
