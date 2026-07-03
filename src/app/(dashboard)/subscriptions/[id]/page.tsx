'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSubscriptions, type Subscription } from '@/hooks/use-subscriptions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChevronLeft,
  Calendar,
  Link as LinkIcon,
  History,
  Bell,
  Trash2,
  Pencil,
  ExternalLink,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import { format, differenceInDays, startOfDay } from 'date-fns';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { StatusBadge } from '@/components/shared/status-badge';
import Link from 'next/link';
import { useLocale } from '@/providers/locale-provider';
import { cn } from '@/lib/utils';
import { UrgencyRules } from '@/lib/urgency';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { clientLogger } from '@/lib/client-logger';
import { FormModal } from '@/components/shared/form-modal';
import {
  SubscriptionForm,
  type SubscriptionFormValues,
  type SubscriptionFormMeta,
} from '@/components/forms/subscription-form';

export default function SubscriptionDetails() {
  const router = useRouter();
  const params = useParams();
  const { id } = params as { id: string };
  const { updateSubscription, markAsPaid, deleteSubscription } = useSubscriptions();
  const { t, dateFnsLocale } = useLocale();

  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchSubscription = useCallback(async () => {
    setIsPageLoading(true);

    try {
      const response = await fetch(`/api/subscriptions/${id}`);
      const data = await response.json();

      if (data.success) {
        setSubscription(data.data);
      } else {
        router.push('/subscriptions');
      }
    } catch (err) {
      clientLogger.error('Failed to fetch subscription', {
        context: 'SubscriptionDetails',
        err,
      });
      router.push('/subscriptions');
    } finally {
      setIsPageLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    // Data fetch on mount: setState happens inside the async resolver, not synchronously here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchSubscription();
  }, [fetchSubscription]);

  const handleUpdate = async (values: SubscriptionFormValues, meta: SubscriptionFormMeta) => {
    setIsSubmitting(true);

    try {
      const { startDate, ...rest } = values;
      const payload: Partial<Subscription> = {
        ...rest,
        amount: parseFloat(values.amount),
      };
      // Only submit the date when the user actually changed it, so an
      // advanced billing date (e.g. from "Mark as Paid") is not reverted.
      if (meta.dateChanged) {
        payload.startDate = format(startDate, 'yyyy-MM-dd');
      }
      const updated = await updateSubscription(id, payload);

      if (updated) {
        await fetchSubscription();
        setIsFormOpen(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkAsPaid = async () => {
    const success = await markAsPaid(id);

    if (success) {
      await fetchSubscription();
    }
  };

  const handleDelete = async () => {
    const success = await deleteSubscription(id);

    if (success) {
      router.push('/subscriptions');
    }
  };

  if (isPageLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">
          {t('subscriptions.loadingDetails', 'Loading subscription details...')}
        </p>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-2xl font-bold">{t('subscriptions.notFound')}</h2>
        <Button asChild variant="link">
          <Link href="/subscriptions">{t('subscriptions.backToList')}</Link>
        </Button>
      </div>
    );
  }

  const nextDate = new Date(subscription.nextBillingDate);
  const daysUntil = differenceInDays(startOfDay(nextDate), startOfDay(new Date()));

  let statusLabel = '';
  if (daysUntil < 0) {
    statusLabel = `${t('dashboard.overdue')} ${Math.abs(daysUntil)} ${Math.abs(daysUntil) === 1 ? t('settings.day') : t('settings.days')}`;
  } else if (daysUntil === 0) {
    statusLabel = t('dashboard.dueToday');
  } else {
    statusLabel = `${t('dashboard.left')} ${daysUntil} ${daysUntil === 1 ? t('settings.day') : t('settings.days')}`;
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/subscriptions">
            <ChevronLeft className="w-5 h-5" />
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">{subscription.name}</h1>
        <StatusBadge
          daysUntil={daysUntil}
          label={statusLabel}
          className="ml-2"
          type="subscription"
          billingCycle={subscription.billingCycle}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 border-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t('subscriptions.details')}</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsFormOpen(true)}>
                <Pencil className="w-4 h-4 mr-2" />
                {t('actions.edit')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-destructive border-destructive/20 hover:bg-destructive/10"
                onClick={() => setIsDeleting(true)}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {t('actions.delete')}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground uppercase font-semibold tracking-wider">
                  {t('subscriptions.amount')}
                </p>
                <div className="text-2xl font-bold">
                  <CurrencyDisplay amount={subscription.amount} currency={subscription.currency} />
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground uppercase font-semibold tracking-wider">
                  {t('subscriptions.billingCycle')}
                </p>
                <p className="text-xl font-semibold capitalize">
                  {t(`subscriptions.${subscription.billingCycle}`, subscription.billingCycle)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground uppercase font-semibold tracking-wider">
                  {t('subscriptions.nextPayment')}
                </p>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  <div className="text-sm font-semibold text-foreground">
                    {format(new Date(subscription.nextBillingDate), 'MMM d, yyyy', {
                      locale: dateFnsLocale,
                    })}
                  </div>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground uppercase font-semibold tracking-wider">
                  {t('subscriptions.startDateLabel')}
                </p>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <p>
                    {format(new Date(subscription.startDate), 'MMMM d, yyyy', {
                      locale: dateFnsLocale,
                    })}
                  </p>
                </div>
              </div>
            </div>

            {subscription.url && (
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground uppercase font-semibold tracking-wider mb-2">
                  {t('subscriptions.website')}
                </p>
                <Button variant="outline" asChild className="w-full justify-start">
                  <a href={subscription.url} target="_blank" rel="noopener noreferrer">
                    <LinkIcon className="w-4 h-4 mr-2" />
                    {subscription.url}
                    <ExternalLink className="w-4 h-4 ml-auto opacity-50" />
                  </a>
                </Button>
              </div>
            )}

            {subscription.notes && (
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground uppercase font-semibold tracking-wider mb-2">
                  {t('subscriptions.notes')}
                </p>
                <div className="bg-muted/50 p-4 rounded-xl text-sm italic">
                  &quot;{subscription.notes}&quot;
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-2 border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-widest text-primary/70">
                {t('subscriptions.quickActions')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-4 pt-0">
              {UrgencyRules.subscription(daysUntil, subscription.billingCycle) !== 'normal' && (
                <Button
                  className={cn(
                    'w-full font-bold shadow-sm transition-all duration-300 active:scale-95 group/paid',
                    UrgencyRules.subscription(daysUntil, subscription.billingCycle) === 'warning'
                      ? 'bg-yellow-400 hover:bg-yellow-500 text-yellow-950 border-yellow-500/50 shadow-yellow-400/20'
                      : 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-500/20'
                  )}
                  onClick={() => void handleMarkAsPaid()}
                >
                  <CheckCircle className="w-4 h-4 mr-2 group-hover/paid:scale-110 transition-transform" />
                  {t('subscriptions.markAsPaid')}
                </Button>
              )}
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground"
                disabled
              >
                <History className="w-4 h-4 mr-2" />
                {t('subscriptions.viewHistory')}
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground"
                disabled
              >
                <Bell className="w-4 h-4 mr-2" />
                {t('subscriptions.manageAlerts')}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                {t('subscriptions.category')}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
                <span className="text-2xl">{subscription.category?.icon || '📦'}</span>
                <div>
                  <p className="font-bold">
                    {subscription.category
                      ? subscription.category.isSystem
                        ? t(
                            `categories.names.${(subscription.category.name ?? '').toLowerCase()}`,
                            subscription.category.name ?? ''
                          )
                        : subscription.category.name
                      : t('subscriptions.uncategorized')}
                  </p>
                  <div
                    className="h-1.5 w-12 rounded-full mt-1"
                    style={{ backgroundColor: subscription.category?.color || '#cbd5e1' }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <FormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        title={t('subscriptions.edit', 'Edit Subscription')}
        description={t('subscriptions.formDescription', 'Enter the details of your subscription.')}
        maxWidth="lg"
      >
        <SubscriptionForm
          initialValues={subscription}
          onSubmit={handleUpdate}
          onCancel={() => setIsFormOpen(false)}
          isLoading={isSubmitting}
        />
      </FormModal>

      <ConfirmationDialog
        open={isDeleting}
        onOpenChange={setIsDeleting}
        onConfirm={handleDelete}
        title={t('subscriptions.delete')}
        description={t('subscriptions.deleteConfirm')}
        confirmText={t('actions.delete')}
        cancelText={t('actions.cancel')}
        variant="destructive"
      />
    </div>
  );
}
