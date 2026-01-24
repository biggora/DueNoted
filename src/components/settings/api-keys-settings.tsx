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
import { clientLogger } from '@/lib/client-logger';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { SettingsSection } from './settings-section';

interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  permission: 'read-only' | 'sync' | 'full-access';
  lastUsedAt?: string;
  createdAt: string;
}

export function ApiKeysSettings() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [permission, setPermission] = useState('read-only');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [keyToDelete, setKeyToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchKeys();
  }, []);

  const fetchKeys = async () => {
    try {
      const response = await fetch('/api/settings/api-keys');
      const data = await response.json();
      if (data.success) {
        setKeys(data.data);
      }
    } catch (error) {
      clientLogger.error('Failed to fetch API keys', { context: 'ApiKeysSettings', error });
      toast.error('Failed to load API keys');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!name) return;
    setIsCreating(true);
    try {
      const response = await fetch('/api/settings/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, permission }),
      });
      const data = await response.json();
      if (data.success) {
        setKeys([data.data, ...keys]);
        setNewKey(data.key);
        setName('');
        setPermission('read-only');
        setIsDialogOpen(false); // Close create dialog
        toast.success('API Key created successfully');
      } else {
        toast.error(data.message || 'Failed to create API key');
      }
    } catch (error) {
      clientLogger.error('Failed to create API key', { context: 'ApiKeysSettings', error });
      toast.error('Failed to create API key');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!keyToDelete) return;
    try {
      const response = await fetch(`/api/settings/api-keys/${keyToDelete}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        setKeys(keys.filter((k) => k.id !== keyToDelete));
        toast.success('API Key deleted');
      } else {
        toast.error('Failed to delete API key');
      }
    } catch (error) {
      clientLogger.error('Failed to delete API key', { context: 'ApiKeysSettings', error });
      toast.error('Failed to delete API key');
    } finally {
      setKeyToDelete(null);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  return (
    <SettingsSection icon={Key} title="API Keys">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            Manage API keys for accessing the DueNoted API.
          </p>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Create New Key
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create API Key</DialogTitle>
                <DialogDescription>
                  Generate a new API key to access your account programmatically.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Friendly Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g. Zapier Integration"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="permission">Permissions</Label>
                  <Select value={permission} onValueChange={setPermission}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="read-only">Read Only</SelectItem>
                      <SelectItem value="sync">Sync</SelectItem>
                      <SelectItem value="full-access">Full Access</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreate} disabled={isCreating || !name}>
                  {isCreating ? 'Creating...' : 'Create Key'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Display New Key Modal */}
        <Dialog open={!!newKey} onOpenChange={(open) => !open && setNewKey(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>API Key Created</DialogTitle>
              <DialogDescription>
                Copy this key now. You won&apos;t be able to see it again!
              </DialogDescription>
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
              <Button onClick={() => setNewKey(null)}>Done</Button>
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
            <div className="text-center py-8 text-muted-foreground border rounded-lg border-dashed">
              No API keys found. Create one to get started.
            </div>
          ) : (
            <div className="border rounded-lg divide-y">
              {keys.map((key) => (
                <div key={key.id} className="p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{key.name}</h4>
                      <Badge variant="outline" className="text-xs">
                        {key.permission}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1 font-mono">
                      {key.prefix}• • • • • • • •
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Created: {format(new Date(key.createdAt), 'MMM d, yyyy')}
                      {key.lastUsedAt &&
                        ` • Last used: ${format(new Date(key.lastUsedAt), 'MMM d, yyyy')}`}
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
        title="Revoke API Key"
        description="Are you sure you want to revoke this API key? Checks using this key will immediately fail."
        confirmText="Revoke"
        variant="destructive"
      />
    </SettingsSection>
  );
}
