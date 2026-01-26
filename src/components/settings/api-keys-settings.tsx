import { useState, useEffect } from 'react';
import { Key, Trash2, Copy, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import ContentBlock from '@/components/ui/content-block';
import { useApiKeys } from '@/hooks/use-api-keys';
import { APP_NAME } from '@/lib/constants';
import { useLocale } from '@/providers/locale-provider';
import { EmptyState } from '@/components/shared/empty-state';

export function ApiKeysSettings() {
  const { t } = useLocale();
  const { keys, isLoading, fetchKeys, createKey, deleteKey } = useApiKeys();
  const [isCreating, setIsCreating] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [permission, setPermission] = useState('read-only');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [keyToDelete, setKeyToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  const handleCreate = async () => {
    if (!name) return;
    setIsCreating(true);
    const result = await createKey(name, permission);
    if (result.success) {
      setNewKey(result.key || null);
      setName('');
      setPermission('read-only');
      setIsDialogOpen(false); // Close create dialog
      toast.success(t('apiKeys.toasts.created'));
    } else {
      toast.error(result.message || t('apiKeys.toasts.failedCreate'));
    }
    setIsCreating(false);
  };

  const handleDelete = async () => {
    if (!keyToDelete) return;
    const success = await deleteKey(keyToDelete);
    if (success) {
      toast.success(t('apiKeys.toasts.deleted'));
    } else {
      toast.error(t('apiKeys.toasts.failedDelete'));
    }
    setKeyToDelete(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success(t('apiKeys.toasts.copied'));
  };

  return (
    <ContentBlock
      icon={<Key className="h-5 w-5" />}
      title={t('apiKeys.title')}
      description={t('apiKeys.description', { appName: APP_NAME })}
      contentClassName="space-y-4"
      headerRight={
        <div className="flex justify-end items-center">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-2" />
                {t('apiKeys.create')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('apiKeys.createTitle')}</DialogTitle>
                <DialogDescription>{t('apiKeys.createDesc')}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t('apiKeys.nameLabel')}</Label>
                  <Input
                    id="name"
                    placeholder={t('apiKeys.namePlaceholder')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="permission">{t('apiKeys.permissionsLabel')}</Label>
                  <Select value={permission} onValueChange={setPermission}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="read-only">{t('apiKeys.readOnly')}</SelectItem>
                      <SelectItem value="sync">{t('apiKeys.sync')}</SelectItem>
                      <SelectItem value="full-access">{t('apiKeys.fullAccess')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  {t('apiKeys.cancel')}
                </Button>
                <Button onClick={handleCreate} disabled={isCreating || !name}>
                  {isCreating ? t('apiKeys.creating') : t('apiKeys.createButton')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Display New Key Modal */}
        <Dialog open={!!newKey} onOpenChange={(open) => !open && setNewKey(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('apiKeys.createdTitle')}</DialogTitle>
              <DialogDescription>{t('apiKeys.createdDesc')}</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 mt-4">
              <code className="flex-1 p-2 bg-muted rounded text-sm break-all font-mono">
                {newKey}
              </code>
              <Button size="icon" variant="ghost" onClick={() => newKey && copyToClipboard(newKey)}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <DialogFooter>
              <Button onClick={() => setNewKey(null)}>{t('apiKeys.done')}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : keys.length === 0 ? (
            <EmptyState
              icon={Key}
              title={t('apiKeys.noKeys')}
              description={t('apiKeys.noKeysDesc')}
              compact
            />
          ) : (
            <div className="border rounded-lg divide-y">
              {keys.map((key) => (
                <div key={key.id} className="p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{key.name}</h4>
                      <Badge variant="outline" className="text-xs">
                        {key.permission === 'read-only'
                          ? t('apiKeys.readOnly')
                          : key.permission === 'sync'
                            ? t('apiKeys.sync')
                            : key.permission === 'full-access'
                              ? t('apiKeys.fullAccess')
                              : key.permission}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1 font-mono">
                      {key.prefix}• • • • • • • •
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {t('apiKeys.created')}: {format(new Date(key.createdAt), 'MMM d, yyyy')}
                      {key.lastUsedAt &&
                        ` • ${t('apiKeys.lastUsed')}: ${format(new Date(key.lastUsedAt), 'MMM d, yyyy')}`}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setKeyToDelete(key.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmationDialog
        open={!!keyToDelete}
        onOpenChange={(open) => !open && setKeyToDelete(null)}
        onConfirm={handleDelete}
        title={t('apiKeys.revokeTitle')}
        description={t('apiKeys.revokeDesc')}
        confirmText={t('apiKeys.revokeConfirm')}
        variant="destructive"
      />
    </ContentBlock>
  );
}
