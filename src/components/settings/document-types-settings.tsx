'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Trash2, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useLocale } from '@/providers/locale-provider';

interface DocumentType {
  id: string;
  name: string;
  isSystem: boolean;
}

export function DocumentTypesSettings() {
  const { t } = useLocale();
  const [types, setTypes] = useState<DocumentType[]>([]);
  const [newType, setNewType] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const fetchTypes = useCallback(async () => {
    try {
      const res = await fetch('/api/document-types');
      const data = await res.json();
      if (data.success) {
        setTypes(data.data);
      }
    } catch {
      toast.error(t('documents.toasts.failedFetchTypes'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchTypes();
  }, [fetchTypes]);

  const handleAdd = async () => {
    if (!newType.trim()) return;

    setAdding(true);
    try {
      const res = await fetch('/api/document-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newType }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(t('documents.toasts.typeAdded'));
        setNewType('');
        fetchTypes();
      } else {
        toast.error(data.message || t('documents.toasts.failedAddType'));
      }
    } catch {
      toast.error(t('documents.toasts.failedAddType'));
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('actions.confirm'))) return;

    try {
      const res = await fetch(`/api/document-types/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (data.success) {
        toast.success(t('documents.toasts.typeDeleted'));
        fetchTypes();
      } else {
        toast.error(data.message || t('documents.toasts.failedDeleteType'));
      }
    } catch {
      toast.error(t('documents.toasts.failedDeleteType'));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {t('documents.title')}
        </CardTitle>
        <CardDescription>{t('settings.manageDocTypes')}</CardDescription>
      </CardHeader>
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
  );
}
