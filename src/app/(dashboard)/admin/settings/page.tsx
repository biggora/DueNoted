'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Download, Loader2, Mail, Webhook, Bell } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SmtpConfigForm } from '@/components/forms/smtp-config-form';
import { WebhookConfigForm } from '@/components/forms/webhook-config-form';
import { ReminderDefaultsForm } from '@/components/forms/reminder-defaults-form';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import type { ReminderDefaults } from '@/lib/settings';

interface SmtpConfig {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  from: string;
  secure: boolean;
  source: 'database' | 'environment' | 'none';
  hasPassword: boolean;
}

interface WebhookConfig {
  enabled: boolean;
  url: string;
  hasSecret: boolean;
  events: string[];
}

interface SettingsData {
  smtp: SmtpConfig;
  webhook: WebhookConfig;
  reminderDefaults: ReminderDefaults;
}

export default function AdminSettingsPage() {
  const { t } = useLocale();
  useDocumentTitle(t('admin.systemSettings', 'System Settings'));
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      const res = await fetch('/api/admin/settings');
      const data = await res.json();
      setSettings(data.data);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('admin.systemSettings', 'System Settings')}</h1>
        <p className="text-muted-foreground">
          {t('admin.manageSettings', 'Manage system configuration')}
        </p>
      </div>

      {loading ? (
        <div className="text-muted-foreground">{t('common.loading', 'Loading...')}</div>
      ) : settings ? (
        <Tabs defaultValue="smtp" className="space-y-4">
          <TabsList>
            <TabsTrigger value="smtp">
              <Mail className="h-4 w-4 mr-2" />
              {t('admin.smtpTitle', 'Email Configuration (SMTP)')}
            </TabsTrigger>
            <TabsTrigger value="webhook">
              <Webhook className="h-4 w-4 mr-2" />
              {t('admin.webhook.title', 'Webhook Configuration')}
            </TabsTrigger>
            <TabsTrigger value="reminder-defaults">
              <Bell className="h-4 w-4 mr-2" />
              {t('admin.reminderDefaults.title', 'Default Reminder Rules')}
            </TabsTrigger>
            <TabsTrigger value="import">
              <Download className="h-4 w-4 mr-2" />
              {t('admin.importData', 'Import Data')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="smtp">
            <Card>
              <CardHeader>
                <CardTitle>{t('admin.smtpTitle', 'Email Configuration (SMTP)')}</CardTitle>
                <CardDescription>
                  {t('admin.smtpDesc', 'SMTP settings for sending email notifications')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SmtpConfigForm initialData={settings.smtp} onSave={fetchSettings} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="webhook">
            <Card>
              <CardHeader>
                <CardTitle>{t('admin.webhook.title', 'Webhook Configuration')}</CardTitle>
                <CardDescription>
                  {t(
                    'admin.webhook.desc',
                    'Global webhook URL for sending notifications. Used when reminders do not have a custom webhook URL.'
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <WebhookConfigForm initialData={settings.webhook} onSave={fetchSettings} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reminder-defaults">
            <Card>
              <CardHeader>
                <CardTitle>{t('admin.reminderDefaults.title', 'Default Reminder Rules')}</CardTitle>
                <CardDescription>
                  {t(
                    'admin.reminderDefaults.desc',
                    'Configure default reminder settings for new subscriptions and documents. These defaults will be applied automatically but can be overridden when creating individual items.'
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ReminderDefaultsForm
                  initialData={settings.reminderDefaults}
                  onSave={fetchSettings}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="import">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5 transform rotate-180" />
                  {t('admin.importData', 'Import Data')}
                </CardTitle>
                <CardDescription>
                  {t(
                    'admin.importDataDesc',
                    'Import data from JSON or CSV files. Supported CSV formats: Subscriptions, Documents.'
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ImportDataForm />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}

function ImportDataForm() {
  const { t } = useLocale();
  const [file, setFile] = useState<File | null>(null);
  const [importType, setImportType] = useState('json');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = async () => {
    if (!file) {
      toast.error(t('settings.toasts.selectFile', 'Please select a file'));
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', importType);

    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        toast.success(t('settings.toasts.dataImported', 'Data imported successfully'));
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } else {
        toast.error(data.message || t('settings.toasts.dataImportFailed', 'Import failed'));
      }
    } catch (error) {
      console.error('Import error:', error);
      toast.error(t('settings.toasts.dataImportFailed', 'Failed to import data'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid w-full max-w-sm items-center gap-1.5">
        <Label htmlFor="import-type">{t('admin.importType', 'Import Type')}</Label>
        <Select value={importType} onValueChange={setImportType}>
          <SelectTrigger id="import-type">
            <SelectValue placeholder={t('actions.selectType', 'Select type')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="json">{t('admin.importBackup', 'Full Backup (JSON)')}</SelectItem>
            <SelectItem value="csv-subscriptions">
              {t('admin.importSubs', 'Subscriptions (CSV)')}
            </SelectItem>
            <SelectItem value="csv-documents">
              {t('admin.importDocs', 'Documents (CSV)')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid w-full max-w-sm items-center gap-1.5">
        <Label htmlFor="file">{t('admin.file', 'File')}</Label>
        <Input
          ref={fileInputRef}
          id="file"
          type="file"
          accept={importType === 'json' ? '.json' : '.csv'}
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
      </div>

      <Button onClick={handleImport} disabled={loading || !file}>
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {t('actions.importing', 'Importing...')}
          </>
        ) : (
          <>
            <Download className="mr-2 h-4 w-4 transform rotate-180" />
            {t('actions.import', 'Import')}
          </>
        )}
      </Button>
    </div>
  );
}
