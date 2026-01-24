'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { useLocale } from '@/providers/locale-provider';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { useSettings } from '@/hooks/use-settings';

export function DocumentTypesSettings() {
  const { t } = useLocale();
  const {
    documentTypes: types,
    isLoadingDocumentTypes: loading,
    fetchDocumentTypes,
    addDocumentType,
    deleteDocumentType,
  } = useSettings();
  const [newType, setNewType] = useState('');
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchDocumentTypes();
  }, [fetchDocumentTypes]);

  const handleAdd = async () => {
    if (!newType.trim()) return;

    setAdding(true);
    const success = await addDocumentType(newType);
    if (success) {
      toast.success(t('documents.toasts.typeAdded'));
      setNewType('');
    }
    setAdding(false);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
  };

  const confirmDelete = async () => {
    if (!deletingId) return;

    const success = await deleteDocumentType(deletingId);
    if (success) {
      toast.success(t('documents.toasts.typeDeleted'));
    }
    setDeletingId(null);
  };

  return (
    <>
      <PageHeader title={t('documents.title')} description={t('settings.manageDocTypes')} />
      <Card>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            {t(
              'documents.typeExplanation',
              'Document types help categorize your documents and provide specialized validation rules for dates and identifiers.'
            )}
          </p>
          <div className="flex gap-2">
            <Input
              placeholder={t('documents.type')}
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            />
            <Button onClick={handleAdd} disabled={adding || !newType.trim()}>
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {t('actions.add')}
            </Button>
          </div>

          {loading ? (
            <div className="flex justify-center p-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {types.map((type) => (
                <Badge
                  key={type.id}
                  variant={type.isSystem ? 'secondary' : 'outline'}
                  className="pl-3 pr-1 py-1 text-sm flex items-center gap-2 h-8"
                >
                  {type.isSystem ? t(`documents.${type.name.toLowerCase()}`) : type.name}
                  {!type.isSystem && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 rounded-full hover:bg-destructive/20 hover:text-destructive"
                      onClick={() => handleDelete(type.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </Badge>
              ))}
              {types.length === 0 && (
                <span className="text-muted-foreground text-sm">{t('documents.noDocTypes')}</span>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={confirmDelete}
        title={t('actions.confirm')}
        description={t(
          'documents.confirmDeleteType',
          'Are you sure you want to delete this document type?'
        )}
        variant="destructive"
      />
    </>
  );
}
