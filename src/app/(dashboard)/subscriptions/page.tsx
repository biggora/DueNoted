'use client';

import { useState } from 'react';
import { useSubscriptions, Subscription } from '@/hooks/use-subscriptions';
import { useCategories, Category } from '@/hooks/use-categories';
import { Button } from '@/components/ui/button';
import {
  Plus,
  Search,
  CreditCard,
  TrendingDown,
  TrendingUp,
  LayoutGrid,
  List as ListIcon,
  Loader2,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SubscriptionForm } from '@/components/forms/subscription-form';
import { SubscriptionCard } from '@/components/shared/subscription-card';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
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
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import { DEFAULT_CURRENCY, NEXT_BILLING_DATE } from '@/lib/constants';

export default function SubscriptionsPage() {
  const { t } = useLocale();
  const {
    subscriptions,
    stats,
    isLoading,
    createSubscription,
    updateSubscription,
    deleteSubscription,
  } = useSubscriptions();

  const { categories } = useCategories();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [sortBy, setSortBy] = useState(NEXT_BILLING_DATE);
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const filteredSubscriptions = subscriptions.filter((sub) => {
    const matchesSearch = sub.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryId === 'all' || sub.category?.id === categoryId;
    return matchesSearch && matchesCategory;
  });

  const handleOpenCreate = () => {
    setEditingSubscription(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (sub: Subscription) => {
    setEditingSubscription(sub);
    setIsFormOpen(true);
  };

  const handleSubmit = async (values: Partial<Subscription>) => {
    if (editingSubscription) {
      const result = await updateSubscription(editingSubscription.id, values);
      if (result) setIsFormOpen(false);
    } else {
      const result = await createSubscription(values);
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
    <div className="p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('subscriptions.title', 'Subscriptions')}
          </h1>
          <p className="text-muted-foreground">
            {t('subscriptions.subtitle', 'Keep track of your recurring expenses.')}
          </p>
        </div>

        <Button onClick={handleOpenCreate} className="w-full md:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          {t('subscriptions.add', 'Add Subscription')}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-primary text-primary-foreground border-none shadow-lg overflow-hidden">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-white/20 rounded-2xl">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium opacity-80">
                {t('subscriptions.monthlyAvg', 'Monthly Avg')}
              </p>
              <h3 className="text-2xl font-bold">
                <CurrencyDisplay amount={stats?.monthlyTotal || 0} currency={DEFAULT_CURRENCY} />
              </h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-muted rounded-2xl">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {t('subscriptions.yearlyProjection', 'Yearly Projection')}
              </p>
              <h3 className="text-2xl font-bold">
                <CurrencyDisplay amount={stats?.yearlyTotal || 0} currency={DEFAULT_CURRENCY} />
              </h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-muted rounded-2xl">
              <TrendingDown className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {t('subscriptions.activeServices', 'Active Services')}
              </p>
              <h3 className="text-2xl font-bold">{stats?.activeCount || 0}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters Bar */}
      <Card className="border-none bg-muted/30">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t('actions.search', 'Search...')}
              className="pl-10 bg-background border-none shadow-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-[160px] bg-background border-none shadow-sm">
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

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px] bg-background border-none shadow-sm">
                <SelectValue placeholder={t('subscriptions.sortBy', 'Sort by')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NEXT_BILLING_DATE}>
                  {t('subscriptions.nextPayment', 'Next Payment')}
                </SelectItem>
                <SelectItem value="amount">{t('subscriptions.amount', 'Amount')}</SelectItem>
                <SelectItem value="name">{t('subscriptions.name', 'Name')}</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex bg-background rounded-lg p-1 shadow-sm border overflow-hidden">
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
        </CardContent>
      </Card>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center p-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : filteredSubscriptions.length > 0 ? (
        <div
          className={cn(
            'grid gap-6',
            view === 'grid'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'grid-cols-1'
          )}
        >
          {filteredSubscriptions.map((sub) => (
            <SubscriptionCard
              key={sub.id}
              subscription={sub}
              onEdit={handleOpenEdit}
              onDelete={setDeletingId}
            />
          ))}
        </div>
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

      {/* Modals */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {editingSubscription
                ? t('subscriptions.edit', 'Edit Subscription')
                : t('subscriptions.add', 'Add Subscription')}
            </DialogTitle>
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
