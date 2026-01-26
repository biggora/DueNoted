'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Pencil,
  Trash2,
  FileText,
  AlertCircle,
  MoreHorizontal,
  ExternalLink,
  LucideIcon,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Document } from '@/hooks/use-documents';
import { format, differenceInDays, startOfDay } from 'date-fns';
import { StatusBadge } from './status-badge';
import { useLocale } from '@/providers/locale-provider';
import { cn } from '@/lib/utils';

interface DocumentCardProps {
  document: Document;
  onEdit: (doc: Document) => void;
  onDelete: (id: string) => void;
  onClick?: (id: string) => void;
}

const TYPE_ICONS: Record<string, LucideIcon> = {
  passport: FileText,
  visa: ExternalLink,
  driver_license: FileText,
  insurance: AlertCircle,
  certificate: FileText,
  custom: FileText,
};

const TYPE_COLORS: Record<string, string> = {
  passport: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  visa: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  driver_license: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
  insurance: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
  certificate: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400',
  custom: 'bg-slate-100 dark:bg-slate-900/30 text-slate-600 dark:text-slate-400',
};

export function DocumentCard({ document, onEdit, onDelete, onClick: _onClick }: DocumentCardProps) {
  const { t } = useLocale();
  const daysUntil = differenceInDays(
    startOfDay(new Date(document.expiryDate)),
    startOfDay(new Date())
  );
  const Icon = TYPE_ICONS[document.type] || FileText;
  const iconColor = TYPE_COLORS[document.type] || TYPE_COLORS.custom;

  let statusLabel = '';
  if (daysUntil < 0) {
    statusLabel = `${Math.abs(daysUntil)} ${Math.abs(daysUntil) === 1 ? t('settings.day') : t('settings.days')} ${t('dashboard.overdue')}`;
  } else if (daysUntil === 0) {
    statusLabel = t('dashboard.dueToday');
  } else {
    statusLabel = `${daysUntil} ${daysUntil === 1 ? t('settings.day') : t('settings.days')} ${t('dashboard.left')}`;
  }

  const displayType =
    document.type === 'custom'
      ? document.customType
      : t(`documents.${document.type}`, document.type.replace('_', ' '));

  return (
    <Card className="premium-card relative group overflow-hidden">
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
                className="h-8 w-8 -mr-2 text-muted-foreground hover:text-foreground"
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
              <DropdownMenuItem onClick={() => onDelete(document.id)} className="text-destructive">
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
              {format(new Date(document.expiryDate), 'MMM d, yyyy')}
            </div>
          </div>
          <StatusBadge daysUntil={daysUntil} label={statusLabel} type="document" />
        </div>
      </CardContent>
    </Card>
  );
}
