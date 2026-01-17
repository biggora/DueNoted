'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Trash2, FileText } from 'lucide-react';
import { toast } from 'sonner';

interface DocumentType {
  id: string;
  name: string;
  isSystem: boolean;
}

export function DocumentTypesSettings() {
  const [types, setTypes] = useState<DocumentType[]>([]);
  const [newType, setNewType] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchTypes();
  }, []);

  const fetchTypes = async () => {
    try {
      const res = await fetch('/api/document-types');
      const data = await res.json();
      if (data.success) {
        setTypes(data.data);
      }
    } catch {
      toast.error('Failed to load document types');
    } finally {
      setLoading(false);
    }
  };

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
        toast.success('Document type added');
        setNewType('');
        fetchTypes();
      } else {
        toast.error(data.message || 'Failed to add type');
      }
    } catch {
      toast.error('Failed to add document type');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure?')) return;

    try {
      const res = await fetch(`/api/document-types/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (data.success) {
        toast.success('Document type deleted');
        fetchTypes();
      } else {
        toast.error(data.message || 'Failed to delete');
      }
    } catch {
      toast.error('Failed to delete document type');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Document Types
        </CardTitle>
        <CardDescription>Manage validation presets for your documents.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex gap-2">
          <Input
            placeholder="New document type (e.g. Visa)"
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
          <Button onClick={handleAdd} disabled={adding || !newType.trim()}>
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add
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
                {type.name}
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
              <span className="text-muted-foreground text-sm">No document types found.</span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
