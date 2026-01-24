'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { RotateCw, Plus, Trash2, Edit2, Plug, CheckCircle, XCircle } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PageHeader } from '@/components/shared/page-header';
import { DataView } from '@/components/shared/data-view';
import { FormModal } from '@/components/shared/form-modal';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { ProviderForm, ProviderFormValues } from '@/components/forms/provider-form';
import { toast } from 'sonner';
import { clientLogger } from '@/lib/client-logger';

interface AuthProvider {
  id: string;
  name: string;
  slug: string;
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  authorizationUrl?: string;
  tokenUrl?: string;
  userInfoUrl?: string;
  scopes: string;
}

export default function AdminIntegrationsPage() {
  const { t } = useLocale();
  useDocumentTitle(t('admin.integrations.title', 'Integrations'));

  const [providers, setProviders] = useState<AuthProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<AuthProvider | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchProviders();
  }, []);

  async function fetchProviders() {
    try {
      const res = await fetch('/api/admin/integrations');
      const json = await res.json();
      setProviders(json.data);
    } catch (error) {
      clientLogger.error('Failed to fetch integrations', { context: 'IntegrationsPage', error });
      toast.error('Failed to load integrations');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!deletingId) return;
    setProcessing(true);

    try {
      const res = await fetch(`/api/admin/integrations?id=${deletingId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success('Provider deleted');
      fetchProviders();
      setDeletingId(null);
    } catch {
      toast.error('Failed to delete provider');
    } finally {
      setProcessing(false);
    }
  }

  async function handleSubmit(data: ProviderFormValues) {
    setProcessing(true);
    // Add ID if editing
    if (editingProvider) {
      Object.assign(data, { id: editingProvider.id });
    }

    try {
      const res = await fetch('/api/admin/integrations', {
        method: editingProvider ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to save');
      }

      toast.success(editingProvider ? 'Provider updated' : 'Provider created');
      setIsFormOpen(false);
      fetchProviders();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }

  const handleOpenCreate = () => {
    setEditingProvider(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (provider: AuthProvider) => {
    setEditingProvider(provider);
    setIsFormOpen(true);
  };

  const filteredProviders = providers.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('admin.integrations.title', 'Integrations')}
        description={t('admin.manageIntegrations', 'Manage Authentication Providers')}
      >
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchProviders} disabled={loading}>
            <RotateCw className={cn('h-4 w-4 mr-2', loading && 'animate-spin')} />
            {t('actions.refresh', 'Refresh')}
          </Button>
          <Button onClick={handleOpenCreate}>
            <Plus className="h-4 w-4 mr-2" />
            {t('admin.integrations.addProvider', 'Add Provider')}
          </Button>
        </div>
      </PageHeader>

      <DataView
        title={t('admin.integrations.providers', 'Authentication Providers')}
        total={filteredProviders.length}
        page={1}
        itemsPerPage={100} // Show all for now
        search={search}
        onSearchChange={setSearch}
        isLoading={loading}
        emptyStateTitle={t('admin.integrations.noProviders', 'No providers found')}
        emptyStateDescription={t(
          'admin.integrations.noProvidersDesc',
          'Get started by adding your first authentication provider.'
        )}
        emptyStateIcon={Plug}
        emptyStateAction={
          <Button onClick={handleOpenCreate}>
            <Plus className="w-4 h-4 mr-2" />
            {t('admin.integrations.addProvider', 'Add Provider')}
          </Button>
        }
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredProviders.map((provider) => (
            <div
              key={provider.id}
              className="border rounded-xl p-5 bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-muted rounded-lg group-hover:bg-primary/10 transition-colors">
                      <Plug className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg">{provider.name}</h3>
                  </div>
                  {provider.enabled ? (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
                      <CheckCircle className="w-3.5 h-3.5" />
                      {t('admin.integrations.active', 'Active')}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-full border">
                      <XCircle className="w-3.5 h-3.5" />
                      {t('admin.integrations.disabled', 'Disabled')}
                    </div>
                  )}
                </div>
                <div className="space-y-2 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {t('admin.integrations.form.slug', 'Slug')}
                    </span>
                    <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">
                      {provider.slug}
                    </code>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {t('admin.integrations.type', 'Type')}
                    </span>
                    <span className="text-foreground">OAuth2 / OpenID</span>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-border/50">
                <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(provider)}>
                  <Edit2 className="w-4 h-4 mr-1.5" /> {t('actions.edit', 'Edit')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/5"
                  onClick={() => setDeletingId(provider.id)}
                >
                  <Trash2 className="w-4 h-4 mr-1.5" /> {t('actions.delete', 'Delete')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </DataView>

      <FormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        title={
          editingProvider
            ? t('admin.integrations.editProvider', 'Edit Provider')
            : t('admin.integrations.addProvider', 'Add Provider')
        }
        description={t(
          'admin.integrations.form.description',
          'Configure OAuth2/OpenID provider details.'
        )}
        maxWidth="lg"
      >
        <ProviderForm
          initialValues={editingProvider}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
          isLoading={processing}
        />
      </FormModal>

      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDelete}
        title={t('admin.integrations.deleteProvider', 'Delete Provider')}
        description={t(
          'admin.integrations.deleteConfirm',
          'Are you sure you want to delete this provider? Users linked to this provider may lose access.'
        )}
      />
    </div>
  );
}
