'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getUrgencyColorClass, UrgencyRules } from '@/lib/urgency';
import { Calendar, Pencil, Trash2, ShieldCheck, AlertTriangle, Info, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useDocuments, Document } from '@/hooks/use-documents';
import type { DocumentType } from '@/config';
import { format, differenceInDays, startOfDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { getDocumentUIConfig, getDocumentTypeLabelKey } from '@/config';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DocumentForm } from '@/components/forms/document-form';
import { useLocale } from '@/providers/locale-provider';
import type { DocumentFormValues } from '@/components/forms/document-form';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import Link from 'next/link';
import { clientLogger } from '@/lib/client-logger';

export default function DocumentDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params as { id: string };
  const { updateDocument, deleteDocument } = useDocuments();
  const { t, dateFnsLocale } = useLocale();

  const [document, setDocument] = useState<Document | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchDocument = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/documents/${id}`);
      const data = await response.json();
      if (data.success) {
        setDocument(data.data);
      } else {
        router.push('/documents');
      }
    } catch (err) {
      clientLogger.error('Failed to fetch document', { context: 'DocumentDetailsPage', err });
      router.push('/documents');
    } finally {
      setIsLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    // Data fetch on mount: setState happens inside the async resolver, not synchronously here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDocument();
  }, [fetchDocument]);

  const handleUpdate = async (values: DocumentFormValues) => {
    const payload: Partial<Document> = {
      ...values,
      type: values.type as DocumentType,
      issueDate: values.issueDate ? format(values.issueDate, 'yyyy-MM-dd') : undefined,
      expiryDate: format(values.expiryDate, 'yyyy-MM-dd'),
    };
    const updated = await updateDocument(id, payload);
    if (updated) {
      setDocument(updated);
      setIsFormOpen(false);
    }
  };

  const handleDelete = async () => {
    const success = await deleteDocument(id);
    if (success) {
      router.push('/documents');
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">{t('documents.loadingDetails')}</p>
      </div>
    );
  }

  if (!document) return null;

  const daysUntil = differenceInDays(
    startOfDay(new Date(document.expiryDate)),
    startOfDay(new Date())
  );
  const isExpired = daysUntil < 0;

  let statusLabel = '';
  if (daysUntil < 0) {
    statusLabel = `${t('dashboard.overdue')} ${Math.abs(daysUntil)} ${Math.abs(daysUntil) === 1 ? t('settings.day') : t('settings.days')}`;
  } else if (daysUntil === 0) {
    statusLabel = t('dashboard.dueToday');
  } else {
    statusLabel = `${t('dashboard.left')} ${daysUntil} ${daysUntil === 1 ? t('settings.day') : t('settings.days')}`;
  }

  const { icon: HeaderIcon, colorClass: typeColorClass } = getDocumentUIConfig(document.type);
  const iconColorClass = isExpired
    ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
    : typeColorClass;

  return (
    <div className="space-y-6 pb-12">
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/documents">{t('documents.title', 'Documents')}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{document.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={cn('p-4 rounded-2xl transition-colors', iconColorClass)}>
            <HeaderIcon size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{document.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="capitalize px-2 py-0.5 rounded-full bg-muted text-xs font-semibold">
                {document.type === 'custom'
                  ? document.customType || t('documents.custom')
                  : t(getDocumentTypeLabelKey(document.type))}
              </span>
              <StatusBadge daysUntil={daysUntil} label={statusLabel} type="document" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsFormOpen(true)}>
            <Pencil size={18} className="mr-2" /> {t('actions.edit')}
          </Button>
          <Button
            variant="outline"
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={() => setIsDeleting(true)}
          >
            <Trash2 size={18} className="mr-2" /> {t('actions.delete')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('documents.info')}</CardTitle>
            <CardDescription>{t('documents.infoDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {t('documents.documentNumber')}
                </p>
                <p className="text-lg font-semibold font-mono tracking-wider">
                  {document.documentNumber || '—'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {t('documents.issuingAuthority')}
                </p>
                <p className="text-lg">{document.issuingAuthority || '—'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {t('documents.issueDate')}
                </p>
                <div className="flex items-center gap-2">
                  <Calendar size={18} className="text-muted-foreground" />
                  <p className="text-lg">
                    {document.issueDate
                      ? format(new Date(document.issueDate), 'MMMM d, yyyy', {
                          locale: dateFnsLocale,
                        })
                      : '—'}
                  </p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {t('documents.expiryDate')}
                </p>
                <div className="flex items-center gap-2">
                  <Calendar
                    size={18}
                    className={cn(isExpired ? 'text-red-500' : 'text-muted-foreground')}
                  />
                  <p className={cn('text-lg font-semibold', isExpired && 'text-red-600')}>
                    {format(new Date(document.expiryDate), 'MMMM d, yyyy', {
                      locale: dateFnsLocale,
                    })}
                  </p>
                </div>
              </div>
            </div>

            {document.notes && (
              <div className="space-y-2 pt-4 border-t">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Info size={14} /> {t('documents.notes')}
                </p>
                <p className="text-muted-foreground bg-muted/30 p-4 rounded-lg italic">
                  &ldquo;{document.notes}&rdquo;
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sidebar Status */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {t('subscriptions.status.active', 'Status')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">{t('documents.daysRemaining')}</span>
                <span
                  className={cn(
                    'font-bold text-xl px-3 py-1 rounded-full text-white',
                    getUrgencyColorClass(UrgencyRules.document(daysUntil))
                  )}
                >
                  {daysUntil < 0 ? t('urgency.expired') : daysUntil}
                </span>
              </div>

              <div className="pt-4 border-t space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <ShieldCheck size={20} className="text-primary mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">{t('documents.validDocTitle')}</p>
                    <p className="text-xs text-muted-foreground">{t('documents.validDocDesc')}</p>
                  </div>
                </div>

                {daysUntil < 30 && (
                  <div
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border',
                      isExpired ? 'bg-red-50 border-red-100' : 'bg-orange-50 border-orange-100'
                    )}
                  >
                    <AlertTriangle
                      size={20}
                      className={cn(isExpired ? 'text-red-500' : 'text-orange-500', 'mt-0.5')}
                    />
                    <div>
                      <p
                        className={cn(
                          'text-sm font-medium',
                          isExpired ? 'text-red-700' : 'text-orange-700'
                        )}
                      >
                        {isExpired
                          ? t('documents.expiredStatus')
                          : t('documents.expiresSoonStatus')}
                      </p>
                      <p className={cn('text-xs', isExpired ? 'text-red-600' : 'text-orange-600')}>
                        {isExpired
                          ? t('documents.expiredAction')
                          : t('documents.expiresSoonAction')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modals */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{t('documents.edit')}</DialogTitle>
          </DialogHeader>
          <DocumentForm
            initialValues={document}
            onSubmit={handleUpdate}
            onCancel={() => setIsFormOpen(false)}
            isLoading={isLoading}
          />
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={isDeleting}
        onOpenChange={setIsDeleting}
        onConfirm={handleDelete}
        title={t('documents.delete')}
        description={t('documents.deleteConfirmWithName', { name: document.name })}
        confirmText={t('actions.delete')}
        cancelText={t('actions.cancel')}
        variant="destructive"
      />
    </div>
  );
}
