'use client';

import type { MouseEvent } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UrgencyRules } from '@/lib/urgency';
import { Subscription } from '@/hooks/use-subscriptions';
import { CurrencyDisplay } from './currency-display';
import { StatusBadge } from './status-badge';
import { format, differenceInDays, startOfDay } from 'date-fns';
import {
  ArchiveRestore,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Trash2,
  CheckCircle,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLocale } from '@/providers/locale-provider';
import { cn } from '@/lib/utils';

interface SubscriptionCardProps {
  subscription: Subscription;
  onEdit: (sub: Subscription) => void;
  onDelete: (id: string) => void;
  onArchive?: (id: string) => void;
  onRestore?: (id: string) => void;
  onMarkAsPaid?: (id: string) => void;
  onClick?: (id: string) => void;
}

export function SubscriptionCard({
  subscription,
  onEdit,
  onDelete,
  onArchive,
  onRestore,
  onMarkAsPaid,
  onClick,
}: SubscriptionCardProps) {
  const { t, dateFnsLocale } = useLocale();
  const moreLabel = t('actions.more', 'More actions');
  const nextDate = new Date(subscription.nextBillingDate);
  const daysUntil = differenceInDays(startOfDay(nextDate), startOfDay(new Date()));

  let statusLabel = '';
  if (daysUntil < 0) {
    statusLabel = `${Math.abs(daysUntil)} ${Math.abs(daysUntil) === 1 ? t('settings.day') : t('settings.days')} ${t('dashboard.overdue')}`;
  } else if (daysUntil === 0) {
    statusLabel = t('dashboard.dueToday');
  } else {
    statusLabel = `${daysUntil} ${daysUntil === 1 ? t('settings.day') : t('settings.days')} ${t('dashboard.left')}`;
  }

  const handleCardClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) {
      return;
    }

    onClick?.(subscription.id);
  };

  const handleMenuAction = (action: () => void) => (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    action();
  };

  return (
    <Card
      className={cn(
        'premium-card relative group overflow-hidden transition-all hover:shadow-lg',
        onClick && 'cursor-pointer active:scale-[0.98]'
      )}
      onClick={handleCardClick}
    >
      {/* Subtle gradient top accent */}
      <div
        className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 via-cyan-500 to-teal-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        aria-hidden="true"
      />
      <CardContent className="pt-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="flex flex-row font-bold text-foreground text-lg mb-1 group-hover:text-primary transition-colors">
              {subscription.name}
              {subscription.isArchived && (
                <span className="ml-2 text-xs font-normal px-2 py-0.5 rounded-full bg-muted text-muted-foreground uppercase tracking-wider">
                  {t('subscriptions.status.archived', 'Archived')}
                </span>
              )}
              {/*Paid Button Integration - Visible only when NOT normal status*/}
              {!subscription.isArchived &&
                onMarkAsPaid &&
                UrgencyRules.subscription(daysUntil, subscription.billingCycle) !== 'normal' && (
                  <div className="ml-2">
                    <Button
                      variant="ghost"
                      className="text-primary hover:text-primary h-7 py-1"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onMarkAsPaid(subscription.id);
                      }}
                    >
                      <CheckCircle className="w-4 h-4 pt-0 group-hover/paid:scale-110 transition-transform" />
                      {t('subscriptions.markAsPaid', 'Mark as Paid')}
                    </Button>
                  </div>
                )}
            </h3>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="-mr-2 size-11 md:size-10 text-muted-foreground hover:text-foreground"
                aria-label={moreLabel}
                title={moreLabel}
                onClick={(event) => {
                  event.stopPropagation();
                }}
              >
                <MoreHorizontal className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onClick={(event) => {
                event.stopPropagation();
              }}
            >
              {subscription.url && (
                <DropdownMenuItem asChild>
                  <a
                    href={subscription.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    {t('subscriptions.visitSite')}
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={handleMenuAction(() => onEdit(subscription))}>
                <Pencil className="w-4 h-4 mr-2" />
                {t('actions.edit')}
              </DropdownMenuItem>

              {subscription.isArchived ? (
                <DropdownMenuItem onClick={handleMenuAction(() => onRestore?.(subscription.id))}>
                  <ArchiveRestore className="w-4 h-4 mr-2" />
                  {t('actions.restore', 'Restore')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={handleMenuAction(() => onArchive?.(subscription.id))}>
                  <ArchiveRestore className="w-4 h-4 mr-2" />
                  {t('actions.archive', 'Archive')}
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleMenuAction(() => onDelete(subscription.id))}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {t('actions.delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Amount & Cycle */}
        <div className="flex flex-row justify-between mb-4">
          <div className="text-sm text-muted-foreground capitalize">
            <p className="flex items-center gap-2">
              {subscription.category?.color && (
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: subscription.category.color }}
                  aria-hidden="true"
                />
              )}
              <span>
                {subscription.category
                  ? subscription.category.isSystem
                    ? t(`categories.names.${(subscription.category.name ?? '').toLowerCase()}`)
                    : subscription.category.name
                  : t('subscriptions.uncategorized')}
              </span>
            </p>
            <div>{t(`subscriptions.${subscription.billingCycle}`)}</div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">
            <CurrencyDisplay amount={subscription.amount} currency={subscription.currency} />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <div>
            <div className="text-xs text-muted-foreground mb-1">
              {t('subscriptions.nextPayment', 'Next Payment')}
            </div>
            <div className="text-sm font-medium text-foreground">
              {format(nextDate, 'MMM d, yyyy', { locale: dateFnsLocale })}
            </div>
          </div>
          <StatusBadge
            daysUntil={daysUntil}
            label={statusLabel}
            type="subscription"
            billingCycle={subscription.billingCycle}
          />
        </div>
      </CardContent>
    </Card>
  );
}
