'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSubscriptions, Subscription } from '@/hooks/use-subscriptions';
import { useCategories, Category } from '@/hooks/use-categories';
import { useDebounce } from '@/hooks/use-debounce';
import { useKeyShortcut } from '@/hooks/use-keyboard-shortcut';
import { Button } from '@/components/ui/button';
import { Plus, Calendar, CheckCircle, PauseCircle } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { useAuth } from '@/hooks/use-auth';
import { getCurrencySymbol } from '@/config/currency';
import { SubscriptionForm } from '@/components/forms/subscription-form';
import { FormModal } from '@/components/shared/form-modal';
import type {
  SubscriptionFormValues,
  SubscriptionFormMeta,
} from '@/components/forms/subscription-form';
import { format } from 'date-fns';
import { SubscriptionCard } from '@/components/shared/subscription-card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DataView } from '@/components/shared/data-view';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { StatCardsSkeleton } from '@/components/shared/skeletons'; // Added StatCardsSkeleton
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import { ITEMS_PER_PAGE } from '@/lib/constants';
import { useCurrencyFormat } from '@/hooks/use-currency-format';

export function SubscriptionsContent() {
  const router = useRouter();
  const { t } = useLocale();
  const { formatCurrency } = useCurrencyFormat();
  const { user } = useAuth();
  const {
    subscriptions,
    stats,
    isLoading,
    page,
    totalPages,
    total,
    refresh,
    fetchStats,
    createSubscription,
    updateSubscription,
    deleteSubscription,
    archiveSubscription,
    restoreSubscription,
    markAsPaid,
  } = useSubscriptions();

  const { categories } = useCategories();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [status, setStatus] = useState<string>('active');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const debouncedSearch = useDebounce(search, 500);

  // Server-side filtering and pagination

  // Server-side filtering and pagination
  useEffect(() => {
    refresh({
      page: 1, // Reset to page 1 on filter change
      search: debouncedSearch,
      categoryId: categoryId === 'all' ? undefined : categoryId,
      status: status === 'archived' ? 'all' : status,
      archived: status === 'archived' ? 'true' : 'false',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, categoryId, status]);

  const handlePageChange = (newPage: number) => {
    refresh({
      page: newPage,
      search: debouncedSearch,
      categoryId: categoryId === 'all' ? undefined : categoryId,
      status: status === 'archived' ? 'all' : status,
      archived: status === 'archived' ? 'true' : 'false',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Fetch stats on mount
  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenCreate = () => {
    setEditingSubscription(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (sub: Subscription) => {
    setEditingSubscription(sub);
    setIsFormOpen(true);
  };

  const handleSubmit = async (values: SubscriptionFormValues, meta: SubscriptionFormMeta) => {
    const { startDate, ...rest } = values;
    const payload: Partial<Subscription> = {
      ...rest,
      amount: parseFloat(values.amount),
    };
    if (editingSubscription) {
      // Only submit the date when the user actually changed it, so an
      // advanced billing date (e.g. from "Mark as Paid") is not reverted.
      if (meta.dateChanged) {
        payload.startDate = format(startDate, 'yyyy-MM-dd');
      }
      const result = await updateSubscription(editingSubscription.id, payload);
      if (result) setIsFormOpen(false);
    } else {
      payload.startDate = format(startDate, 'yyyy-MM-dd');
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

  const handleArchive = async () => {
    if (archivingId) {
      await archiveSubscription(archivingId);
      setArchivingId(null);
    }
  };

  const handleRestore = async () => {
    if (restoringId) {
      await restoreSubscription(restoringId);
      setRestoringId(null);
    }
  };

  const handleMarkAsPaid = async (id: string) => {
    await markAsPaid(id);
  };

  // Keyboard shortcuts
  useKeyShortcut('/', {}, () => {
    document.getElementById('search-input')?.focus();
  });

  useKeyShortcut('n', { ctrlOrMeta: true }, () => {
    handleOpenCreate();
  });

  const currencySymbol = getCurrencySymbol(user?.currency);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('subscriptions.title', 'Subscriptions')}
        description={t('subscriptions.subtitle', 'Manage all your recurring subscriptions')}
      >
        <Button onClick={handleOpenCreate}>
          <Plus className="mr-2 h-4 w-4" />
          {t('subscriptions.add', 'Add Subscription')}
        </Button>
      </PageHeader>

      {/* Stats Cards */}
      {isLoading && !stats ? (
        <StatCardsSkeleton />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            label={t('subscriptions.active', 'Active')}
            value={stats?.activeCount || 0}
            subtext={t('subscriptions.activeServices', 'Active Subscriptions')}
            icon={CheckCircle}
            iconColorClass="text-emerald-600 dark:text-emerald-400"
            iconBgClass="bg-emerald-100 dark:bg-emerald-900/30"
          />
          <StatCard
            label={t('subscriptions.inactive', 'Inactive')}
            value={stats?.inactiveCount || 0}
            subtext={t('subscriptions.inactiveServices', 'Inactive Subscriptions')}
            icon={PauseCircle}
            iconColorClass="text-orange-600 dark:text-orange-400"
            iconBgClass="bg-orange-100 dark:bg-orange-900/30"
          />
          <StatCard
            label={t('dashboard.monthly', 'Monthly')}
            value={formatCurrency(stats?.monthlyTotal || 0, { currency: user?.currency })}
            subtext={t('subscriptions.monthlyAvg', 'Monthly Total')}
            icon={
              <span className="text-xl font-bold leading-none select-none">{currencySymbol}</span>
            }
            iconColorClass="text-blue-600 dark:text-blue-400"
            iconBgClass="bg-blue-100 dark:bg-blue-900/30"
          />
          <StatCard
            label={t('dashboard.yearly', 'Yearly')}
            value={formatCurrency(stats?.yearlyTotal || 0, { currency: user?.currency })}
            subtext={t('subscriptions.yearlyProjection', 'Yearly Total')}
            icon={Calendar}
            iconColorClass="text-purple-600 dark:text-purple-400"
            iconBgClass="bg-purple-100 dark:bg-purple-900/30"
          />
        </div>
      )}

      <DataView
        title={t('subscriptions.all', 'All Subscriptions')}
        total={total}
        page={page}
        itemsPerPage={ITEMS_PER_PAGE}
        search={search}
        onSearchChange={setSearch}
        view={view}
        onViewChange={setView}
        isLoading={isLoading}
        filters={
          <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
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

            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-full md:w-[150px] bg-background">
                <SelectValue placeholder={t('subscriptions.status', 'Status')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">{t('subscriptions.status.active', 'Active')}</SelectItem>
                <SelectItem value="inactive">
                  {t('subscriptions.status.inactive', 'Inactive')}
                </SelectItem>
                <SelectItem value="archived">
                  {t('subscriptions.status.archived', 'Archived')}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
        pagination={
          <PaginationControls
            currentPage={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            isLoading={isLoading}
          />
        }
        emptyStateTitle={t('subscriptions.noFound', 'No subscriptions found')}
        emptyStateDescription={
          search || categoryId !== 'all'
            ? t('subscriptions.adjustFilters', 'Try adjusting your filters.')
            : t('subscriptions.noActive', "You haven't added any subscriptions yet.")
        }
        emptyStateAction={
          !(search || categoryId !== 'all') && (
            <Button onClick={handleOpenCreate}>
              {t('subscriptions.addFirst', 'Add your first subscription')}
            </Button>
          )
        }
      >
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
              onEdit={() => handleOpenEdit(sub)}
              onDelete={() => setDeletingId(sub.id)}
              onArchive={() => setArchivingId(sub.id)}
              onRestore={() => setRestoringId(sub.id)}
              onMarkAsPaid={handleMarkAsPaid}
              onClick={(id) => router.push(`/subscriptions/${id}`)}
            />
          ))}
        </div>
      </DataView>

      {/* Modals */}
      <ConfirmationDialog
        open={!!archivingId}
        onOpenChange={(open) => !open && setArchivingId(null)}
        onConfirm={handleArchive}
        title={t('actions.archive', 'Archive Subscription')}
        description={t(
          'subscriptions.archiveConfirm',
          'Are you sure you want to archive this subscription? It will be moved to the archive and reminders will be disabled.'
        )}
      />

      <ConfirmationDialog
        open={!!restoringId}
        onOpenChange={(open) => !open && setRestoringId(null)}
        onConfirm={handleRestore}
        title={t('actions.restore', 'Restore Subscription')}
        description={t(
          'subscriptions.restoreConfirm',
          'Are you sure you want to restore this subscription? It will be moved back to the active list and reminders will be re-enabled.'
        )}
      />
      <FormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        title={
          editingSubscription
            ? t('subscriptions.edit', 'Edit Subscription')
            : t('subscriptions.add', 'Add Subscription')
        }
        description={t('subscriptions.formDescription', 'Enter the details of your subscription.')}
        maxWidth="lg"
      >
        <SubscriptionForm
          initialValues={editingSubscription}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
          isLoading={isLoading}
        />
      </FormModal>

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
