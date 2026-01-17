'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Subscription } from '@/hooks/use-subscriptions';
import { CurrencyDisplay } from './currency-display';
import { StatusBadge } from './status-badge';
import { format, differenceInDays } from 'date-fns';
import { ExternalLink, MoreVertical, Pencil, Trash2, Calendar } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLocale } from '@/providers/locale-provider';

interface SubscriptionCardProps {
  subscription: Subscription;
  onEdit: (sub: Subscription) => void;
  onDelete: (id: string) => void;
}

export function SubscriptionCard({ subscription, onEdit, onDelete }: SubscriptionCardProps) {
  const { t } = useLocale();
  const nextDate = new Date(subscription.nextBillingDate);
  const daysUntil = differenceInDays(nextDate, new Date());

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md border-2">
      <div
        className="h-1.5 w-full"
        style={{ backgroundColor: subscription.category?.color || '#cbd5e1' }}
      />
      <CardHeader className="flex flex-row items-start justify-between p-4 pb-2 space-y-0">
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center w-10 h-10 rounded-xl text-xl shadow-sm"
            style={{
              backgroundColor: subscription.category
                ? `${subscription.category.color}15`
                : '#f1f5f9',
              color: subscription.category?.color || '#64748b',
            }}
          >
            {subscription.category?.icon || '📦'}
          </div>
          <div>
            <h3 className="font-semibold text-base leading-tight">{subscription.name}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {subscription.category
                ? subscription.category.isSystem
                  ? t(`categories.names.${subscription.category.name.toLowerCase()}`)
                  : subscription.category.name
                : t('subscriptions.uncategorized')}
            </p>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(subscription)}>
              <Pencil className="w-4 h-4 mr-2" />
              {t('actions.edit')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDelete(subscription.id)}
              className="text-destructive"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {t('actions.delete')}
            </DropdownMenuItem>
            {subscription.url && (
              <DropdownMenuItem asChild>
                <a href={subscription.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  {t('subscriptions.visitSite')}
                </a>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>

      <CardContent className="p-4 pt-2">
        <div className="flex items-center justify-between mb-4">
          <div className="flex flex-col">
            <span className="text-2xl font-bold tracking-tight">
              <CurrencyDisplay amount={subscription.amount} currency={subscription.currency} />
            </span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
              {t('common.per')} {t(`subscriptions.${subscription.billingCycle}`)}
            </span>
          </div>
          <StatusBadge daysUntil={daysUntil} />
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/30 p-2 rounded-lg">
          <Calendar className="w-4 h-4" />
          <span>
            {t('common.next')}: <b>{format(nextDate, 'MMM d, yyyy')}</b>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
