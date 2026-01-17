'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Pencil,
  Trash2,
  FileText,
  Calendar,
  AlertCircle,
  MoreVertical,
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
import { format, differenceInDays } from 'date-fns';
import { StatusBadge } from './status-badge';
import { useLocale } from '@/providers/locale-provider';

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

export function DocumentCard({ document, onEdit, onDelete, onClick }: DocumentCardProps) {
  const { t } = useLocale();
  const daysUntil = differenceInDays(new Date(document.expiryDate), new Date());
  const Icon = TYPE_ICONS[document.type] || FileText;

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit(document);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(document.id);
  };

  const displayType =
    document.type === 'custom'
      ? document.customType
      : t(`documents.${document.type}`, document.type.replace('_', ' '));

  return (
    <Card
      className="group hover:shadow-md transition-all cursor-pointer border-l-4"
      style={{
        borderLeftColor: daysUntil < 0 ? '#ef4444' : daysUntil < 30 ? '#f59e0b' : '#10b981',
      }}
      onClick={() => onClick?.(document.id)}
    >
      <CardHeader className="flex flex-row items-start justify-between p-4 pb-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
            <Icon size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-base line-clamp-1">{document.name}</h3>
            <p className="text-xs text-muted-foreground capitalize">{displayType}</p>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreVertical size={16} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleEdit}>
              <Pencil size={14} className="mr-2" /> {t('actions.edit', 'Edit')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleDelete} className="text-red-600">
              <Trash2 size={14} className="mr-2" /> {t('actions.delete', 'Delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>

      <CardContent className="p-4 pt-2 space-y-3">
        {document.documentNumber && (
          <div className="text-sm font-medium bg-muted/50 p-2 rounded border border-dashed text-center">
            {document.documentNumber}
          </div>
        )}

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center text-muted-foreground gap-1">
            <Calendar size={14} />
            <span>
              {t('documents.expires', 'Expires')}{' '}
              {format(new Date(document.expiryDate), 'MMM d, yyyy')}
            </span>
          </div>
          <StatusBadge daysUntil={daysUntil} />
        </div>
      </CardContent>
    </Card>
  );
}
