'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, MoreHorizontal, ExternalLink } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Document } from '@/hooks/use-documents';
import { format, differenceInDays, startOfDay } from 'date-fns';
import { StatusBadge } from './status-badge';
import { useLocale } from '@/providers/locale-provider';
import { cn } from '@/lib/utils';
import { getDocumentUIConfig, getDocumentTypeLabelKey } from '@/config';

interface DocumentCardProps {
  document: Document;
  onEdit: (doc: Document) => void;
  onDelete: (id: string) => void;
  onClick?: (id: string) => void;
}

export function DocumentCard({ document, onEdit, onDelete, onClick: _onClick }: DocumentCardProps) {
  const { t, dateFnsLocale } = useLocale();
  const moreLabel = t('actions.more', 'More actions');
  const daysUntil = differenceInDays(
    startOfDay(new Date(document.expiryDate)),
    startOfDay(new Date())
  );
  const { icon: Icon, colorClass: iconColor } = getDocumentUIConfig(document.type);
  const typeLabelKey = getDocumentTypeLabelKey(document.type);

  let statusLabel = '';
  if (daysUntil < 0) {
    statusLabel = `${Math.abs(daysUntil)} ${Math.abs(daysUntil) === 1 ? t('settings.day') : t('settings.days')} ${t('dashboard.overdue')}`;
  } else if (daysUntil === 0) {
    statusLabel = t('dashboard.dueToday');
  } else {
    statusLabel = `${daysUntil} ${daysUntil === 1 ? t('settings.day') : t('settings.days')} ${t('dashboard.left')}`;
  }

  const displayType =
    document.type === 'custom' ? document.customType || t('documents.custom') : t(typeLabelKey);

  return (
    <Card
      className={cn(
        'premium-card relative group overflow-hidden transition-all hover:shadow-lg',
        _onClick && 'cursor-pointer active:scale-[0.98]'
      )}
      onClick={() => _onClick?.(document.id)}
    >
      {/* Subtle gradient top accent */}
      <div
        className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 via-cyan-500 to-teal-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        aria-hidden="true"
      />
      <CardContent className="pt-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3 flex-1">
            <div className={cn('p-2 rounded-lg', iconColor)}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-foreground text-lg mb-1 group-hover:text-primary transition-colors line-clamp-1">
                {document.name}
              </h3>
              <p className="text-sm text-muted-foreground capitalize">{displayType}</p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="-mr-2 size-11 md:size-10 text-muted-foreground hover:text-foreground"
                aria-label={moreLabel}
                title={moreLabel}
              >
                <MoreHorizontal className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {document.url && (
                <DropdownMenuItem onClick={() => window.open(document.url, '_blank')}>
                  <ExternalLink className="w-4 h-4 mr-2" />
                  {t('documents.visitSite', 'Visit Site')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => onEdit(document)}>
                <Pencil className="w-4 h-4 mr-2" />
                {t('actions.edit', 'Edit')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(document.id)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {t('actions.delete', 'Delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Document Number */}
        {document.documentNumber && (
          <div className="mb-4 text-sm font-medium bg-muted/50 p-2 rounded border border-dashed text-center">
            {document.documentNumber}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <div>
            <div className="text-xs text-muted-foreground mb-1">
              {t('documents.expires', 'Expires')}
            </div>
            <div className="text-sm font-medium text-foreground">
              {format(new Date(document.expiryDate), 'MMM d, yyyy', { locale: dateFnsLocale })}
            </div>
          </div>
          <StatusBadge daysUntil={daysUntil} label={statusLabel} type="document" />
        </div>
      </CardContent>
    </Card>
  );
}
