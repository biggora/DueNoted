'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Filter, AlertTriangle, FolderOpen, CheckCircle } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDocuments, Document } from '@/hooks/use-documents';
import type { DocumentFormValues } from '@/components/forms/document-form';
import type { DocumentType } from '@/config';
import { useDebounce } from '@/hooks/use-debounce';
import { useKeyShortcut } from '@/hooks/use-keyboard-shortcut';
import { DocumentCard } from '@/components/shared/document-card';
import { DocumentForm } from '@/components/forms/document-form';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { FormModal } from '@/components/shared/form-modal';
import { DataView } from '@/components/shared/data-view';
import { StatCardsSkeleton } from '@/components/shared/skeletons';
import { useLocale } from '@/providers/locale-provider';
import { ITEMS_PER_PAGE } from '@/lib/constants';

export function DocumentsContent() {
  const { t } = useLocale();
  const {
    documents,
    stats,
    isLoading,
    page,
    totalPages,
    total,
    refresh,
    fetchStats,
    createDocument,
    updateDocument,
    deleteDocument,
  } = useDocuments();

  const router = useRouter();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDocument, setEditingDocument] = useState<Document | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Server-side filtering and pagination
  useEffect(() => {
    refresh({
      page: 1, // Reset to page 1 on filter change
      search: debouncedSearch,
      type: typeFilter === 'all' ? undefined : typeFilter,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, typeFilter]);

  const handlePageChange = (newPage: number) => {
    refresh({
      page: newPage,
      search: debouncedSearch,
      type: typeFilter === 'all' ? undefined : typeFilter,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Fetch stats on mount
  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenCreate = () => {
    setEditingDocument(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (doc: Document) => {
    setEditingDocument(doc);
    setIsFormOpen(true);
  };

  const handleSubmit = async (values: DocumentFormValues) => {
    const payload: Partial<Document> = {
      ...values,
      type: values.type as DocumentType,
      issueDate: values.issueDate?.toISOString(),
      expiryDate: values.expiryDate.toISOString(),
    };
    if (editingDocument) {
      const success = await updateDocument(editingDocument.id, payload);
      if (success) setIsFormOpen(false);
    } else {
      const success = await createDocument(payload);
      if (success) setIsFormOpen(false);
    }
  };

  const handleDelete = async () => {
    if (deletingId) {
      const success = await deleteDocument(deletingId);
      if (success) setDeletingId(null);
    }
  };

  // Keyboard shortcuts
  useKeyShortcut('/', {}, () => {
    document.getElementById('search-input')?.focus();
  });

  useKeyShortcut('n', { ctrlOrMeta: true }, () => {
    handleOpenCreate();
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title={t('documents.title', 'Documents')}
        description={t(
          'documents.subtitle',
          'Manage your passports, licenses, visas, and other important documents.'
        )}
      >
        <Button onClick={handleOpenCreate}>
          <Plus className="mr-2 h-4 w-4" />
          {t('documents.add', 'Add Document')}
        </Button>
      </PageHeader>

      {/* Stats Cards */}
      {isLoading && !stats ? (
        <StatCardsSkeleton />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            label={t('documents.totalDocuments', 'Total Documents')}
            value={stats?.documentCount || 0}
            subtext={t('documents.trackedDocuments', 'Tracked Documents')}
            icon={FolderOpen}
            iconColorClass="text-blue-600 dark:text-blue-400"
            iconBgClass="bg-blue-100 dark:bg-blue-900/30"
          />
          <StatCard
            label={t('documents.validDocuments', 'Valid Documents')}
            value={stats?.validDocumentCount || 0}
            subtext={t('documents.activeDocuments', 'Active Documents')}
            icon={CheckCircle}
            iconColorClass="text-emerald-600 dark:text-emerald-400"
            iconBgClass="bg-emerald-100 dark:bg-emerald-900/30"
          />
          <StatCard
            label={t('documents.expiringSoon', 'Expiring Soon')}
            value={stats?.expiringDocumentCount || 0}
            subtext={t('documents.expiringIn30Days', 'Expiring in 30 days')}
            icon={AlertTriangle}
            iconColorClass="text-amber-600 dark:text-amber-400"
            iconBgClass="bg-amber-100 dark:bg-amber-900/30"
            borderColorClass={
              (stats?.expiringDocumentCount || 0) > 0
                ? 'border-amber-500 ring-4 ring-amber-500/10 dark:ring-amber-500/20'
                : ''
            }
          />
          <StatCard
            label={t('documents.expiredDocuments', 'Expired Documents')}
            value={stats?.expiredDocumentCount || 0}
            subtext={t('documents.actionRequired', 'Action required')}
            icon={AlertTriangle}
            iconColorClass="text-red-600 dark:text-red-400"
            iconBgClass="bg-red-100 dark:bg-red-900/30"
            borderColorClass={
              (stats?.expiredDocumentCount || 0) > 0
                ? 'border-red-500 ring-4 ring-red-500/10 dark:ring-red-500/20'
                : ''
            }
          />
        </div>
      )}

      <DataView
        title={t('documents.allDocuments', 'All Documents')}
        total={total}
        page={page}
        itemsPerPage={ITEMS_PER_PAGE}
        search={search}
        onSearchChange={setSearch}
        isLoading={isLoading}
        filters={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full md:w-auto bg-background">
                <Filter className="w-4 h-4 mr-2" />
                {typeFilter === 'all'
                  ? t('documents.allTypes', 'All Types')
                  : t(`documents.types.${typeFilter}`, typeFilter)}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>{t('documents.filterType', 'Filter by Type')}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={typeFilter === 'all'}
                onCheckedChange={() => setTypeFilter('all')}
              >
                {t('documents.allDocuments', 'All Documents')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={typeFilter === 'passport'}
                onCheckedChange={() => setTypeFilter('passport')}
              >
                {t('documents.passport', 'Passport')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={typeFilter === 'driver_license'}
                onCheckedChange={() => setTypeFilter('driver_license')}
              >
                {t('documents.driverLicense', 'Driver License')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={typeFilter === 'visa'}
                onCheckedChange={() => setTypeFilter('visa')}
              >
                {t('documents.visa', 'Visa')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={typeFilter === 'insurance'}
                onCheckedChange={() => setTypeFilter('insurance')}
              >
                {t('documents.insurance', 'Insurance')}
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
        pagination={
          <PaginationControls
            currentPage={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            isLoading={isLoading}
          />
        }
        emptyStateTitle={t('documents.noFound', 'No documents found')}
        emptyStateDescription={
          search || typeFilter !== 'all'
            ? t('documents.adjustFilters', 'Try adjusting your filters.')
            : t('documents.noActive', "You haven't added any documents yet.")
        }
        emptyStateAction={
          !(search || typeFilter !== 'all') && (
            <Button onClick={handleOpenCreate}>
              <Plus className="w-4 h-4 mr-2" />
              {t('documents.addFirst', 'Add your first document')}
            </Button>
          )
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onEdit={() => handleOpenEdit(doc)}
              onDelete={() => setDeletingId(doc.id)}
              onClick={(id) => router.push(`/documents/${id}`)}
            />
          ))}
        </div>
      </DataView>

      {/* Modals */}
      <FormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        title={
          editingDocument
            ? t('documents.edit', 'Edit Document')
            : t('documents.add', 'Add Document')
        }
        description={t('documents.formDescription', 'Enter the details of your document.')}
        maxWidth="lg"
      >
        <DocumentForm
          initialValues={editingDocument}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
          isLoading={isLoading}
        />
      </FormModal>

      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDelete}
        title={t('documents.delete', 'Delete Document')}
        description={t(
          'documents.deleteConfirm',
          'Are you sure you want to delete this document? This action cannot be undone.'
        )}
      />
    </div>
  );
}
