'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Plus, Search, Filter, LayoutGrid, List, Loader2 } from 'lucide-react';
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
import { DocumentCard } from '@/components/shared/document-card';
import { DocumentForm } from '@/components/forms/document-form';
import { EmptyState } from '@/components/shared/empty-state';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';

export default function DocumentsPage() {
  const router = useRouter();
  const { t } = useLocale();
  const { documents, isLoading, createDocument, updateDocument, deleteDocument } = useDocuments();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDocument, setEditingDocument] = useState<Document | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(search.toLowerCase()) ||
      doc.documentNumber?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'all' || doc.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleOpenCreate = () => {
    setEditingDocument(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (doc: Document) => {
    setEditingDocument(doc);
    setIsFormOpen(true);
  };

  const handleSubmit = async (values: Partial<Document>) => {
    if (editingDocument) {
      const success = await updateDocument(editingDocument.id, values);
      if (success) setIsFormOpen(false);
    } else {
      const success = await createDocument(values);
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
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('documents.title', 'Documents')}</h1>
          <p className="text-muted-foreground">
            {t(
              'documents.subtitle',
              'Manage your passports, licenses, visas, and other important documents.'
            )}
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="w-full md:w-auto">
          <Plus size={18} className="mr-2" /> {t('documents.add', 'Add Document')}
        </Button>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-card p-4 rounded-xl border">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            size={18}
          />
          <Input
            placeholder={t('actions.search', 'Search') + '...'}
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-10">
                <Filter size={18} className="mr-2" />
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

          <div className="flex items-center border rounded-md ml-auto sm:ml-0">
            <Button
              variant={view === 'grid' ? 'secondary' : 'ghost'}
              size="icon"
              className="h-9 w-9 rounded-r-none"
              onClick={() => setView('grid')}
            >
              <LayoutGrid size={18} />
            </Button>
            <Button
              variant={view === 'list' ? 'secondary' : 'ghost'}
              size="icon"
              className="h-9 w-9 rounded-l-none"
              onClick={() => setView('list')}
            >
              <List size={18} />
            </Button>
          </div>
        </div>
      </div>

      {isLoading && documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-muted-foreground animate-pulse">
            {t('documents.loading', 'Loading your documents...')}
          </p>
        </div>
      ) : filteredDocuments.length > 0 ? (
        <div
          className={cn(
            'grid gap-6',
            view === 'grid'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'grid-cols-1'
          )}
        >
          {filteredDocuments.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onEdit={handleOpenEdit}
              onDelete={setDeletingId}
              onClick={(id) => router.push(`/documents/${id}`)}
            />
          ))}
        </div>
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

      {/* Modals */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {editingDocument
                ? t('documents.edit', 'Edit Document')
                : t('documents.addNew', 'Add New Document')}
            </DialogTitle>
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
