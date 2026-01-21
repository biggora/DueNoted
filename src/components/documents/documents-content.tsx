'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Plus,
  Search,
  Filter,
  LayoutGrid,
  List,
  Loader2,
  FolderOpen,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { DocumentCard } from '@/components/shared/document-card';
import { DocumentForm } from '@/components/forms/document-form';
import { EmptyState } from '@/components/shared/empty-state';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { PaginationControls } from '@/components/shared/pagination-controls';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import { ITEMS_PER_PAGE } from '@/lib/constants';

export function DocumentsContent() {
  const router = useRouter();
  const { t } = useLocale();
  const {
    documents,
    stats,
    isLoading,
    page,
    totalPages,
    total,
    refresh,
    createDocument,
    updateDocument,
    deleteDocument,
  } = useDocuments();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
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

      {/* Main Content Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="px-6 py-5 border-b border-border flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="flex flex-col text-center md:text-left">
            <h2 className="text-xl font-bold text-foreground">
              {t('documents.allDocuments', 'All Documents')}
            </h2>
            {documents.length > 0 && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {t('common.showing', 'Showing')} {(page - 1) * ITEMS_PER_PAGE + 1}-
                {Math.min(page * ITEMS_PER_PAGE, total)} {t('common.of', 'of')} {total}
              </p>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder={t('actions.search', 'Search...')}
                className="pl-10 w-full md:w-64 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full md:w-auto bg-background">
                  <Filter className="w-4 h-4 mr-2" />
                  {typeFilter === 'all'
                    ? t('documents.allTypes', 'All Types')
                    : t(`documents.${typeFilter}`, typeFilter)}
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

            <div className="flex bg-background rounded-lg p-1 shadow-sm border border-border">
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
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="p-6">
          {isLoading && documents.length === 0 ? (
            <div className="flex items-center justify-center p-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : documents.length > 0 ? (
            <>
              <div
                className={cn(
                  'grid gap-6',
                  view === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                )}
              >
                {documents.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    document={doc}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingId}
                    onClick={(id) => router.push(`/documents/${id}`)}
                  />
                ))}
              </div>
              <PaginationControls
                currentPage={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                isLoading={isLoading}
              />
            </>
          ) : (
            <EmptyState
              icon={search || typeFilter !== 'all' ? Filter : FileText}
              title={
                search || typeFilter !== 'all'
                  ? t('documents.noFound', 'No documents found')
                  : t('documents.noActive', 'No documents yet')
              }
              description={
                search || typeFilter !== 'all'
                  ? t(
                      'documents.noFoundDesc',
                      "Try adjusting your filters or search query to find what you're looking for."
                    )
                  : t(
                      'documents.noActiveDesc',
                      'Keep track of your passports, licenses, and other important documents in one place.'
                    )
              }
              action={
                !(search || typeFilter !== 'all') ? (
                  <Button onClick={handleOpenCreate}>
                    {t('documents.addFirst', 'Add your first document')}
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>
      </div>

      {/* Modals */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {editingDocument
                ? t('documents.edit', 'Edit Document')
                : t('documents.addNew', 'Add New Document')}
            </DialogTitle>
            <DialogDescription>
              {t('documents.formDescription', 'Enter the details of your document.')}
            </DialogDescription>
          </DialogHeader>
          <DocumentForm
            initialValues={editingDocument}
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
        title={t('documents.delete', 'Delete Document')}
        description={t(
          'documents.deleteConfirm',
          'Are you sure you want to delete this document? This action cannot be undone.'
        )}
      />
    </div>
  );
}
