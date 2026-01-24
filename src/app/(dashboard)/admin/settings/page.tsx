'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Mail, Webhook, Bell, RotateCw } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SmtpConfigForm } from '@/components/forms/smtp-config-form';
import { WebhookConfigForm } from '@/components/forms/webhook-config-form';
import { ReminderDefaultsForm } from '@/components/forms/reminder-defaults-form';
import { ImportDataForm } from '@/components/settings/import-data-form';
import { SettingsSection } from '@/components/settings/settings-section';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PageHeader } from '@/components/shared/page-header';
import type { ReminderDefaults } from '@/lib/settings';
import { clientLogger } from '@/lib/client-logger';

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
      clientLogger.error('Failed to fetch admin settings', { context: 'AdminSettingsPage', error });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('admin.systemSettings', 'System Settings')}
        description={t('admin.manageSettings', 'Manage system configuration')}
      >
        <Button variant="outline" size="sm" onClick={fetchSettings} disabled={loading}>
          <RotateCw className={cn('h-4 w-4 mr-2', loading && 'animate-spin')} />
          {t('actions.refresh', 'Refresh')}
        </Button>
      </PageHeader>

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : settings ? (
        <Tabs defaultValue="smtp" className="space-y-4">
          <TabsList>
            <TabsTrigger value="smtp">
              <Mail className="h-4 w-4 mr-2" />
              {t('admin.smtpTitle', 'Email')}
            </TabsTrigger>
            <TabsTrigger value="webhook">
              <Webhook className="h-4 w-4 mr-2" />
              {t('admin.webhook.title', 'Webhook')}
            </TabsTrigger>
            <TabsTrigger value="reminder-defaults">
              <Bell className="h-4 w-4 mr-2" />
              {t('admin.reminderDefaults.title', 'Reminders')}
            </TabsTrigger>
            <TabsTrigger value="import">
              <Download className="h-4 w-4 mr-2" />
              {t('admin.importData', 'Import')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="smtp">
            <SettingsSection
              icon={Mail}
              title={t('admin.smtpTitle', 'Email Configuration (SMTP)')}
              description={t('admin.smtpDesc', 'SMTP settings for sending email notifications')}
            >
              <SmtpConfigForm initialData={settings.smtp} onSave={fetchSettings} />
            </SettingsSection>
          </TabsContent>

          <TabsContent value="webhook">
            <SettingsSection
              icon={Webhook}
              title={t('admin.webhook.title', 'Webhook Configuration')}
              description={t(
                'admin.webhook.desc',
                'Global webhook URL for sending notifications. Used when reminders do not have a custom webhook URL.'
              )}
            >
              <WebhookConfigForm initialData={settings.webhook} onSave={fetchSettings} />
            </SettingsSection>
          </TabsContent>

          <TabsContent value="reminder-defaults">
            <SettingsSection
              icon={Bell}
              title={t('admin.reminderDefaults.title', 'Default Reminder Rules')}
              description={t(
                'admin.reminderDefaults.desc',
                'Configure default reminder settings for new subscriptions and documents.'
              )}
            >
              <ReminderDefaultsForm
                initialData={settings.reminderDefaults}
                onSave={fetchSettings}
              />
            </SettingsSection>
          </TabsContent>

          <TabsContent value="import">
            <SettingsSection
              icon={Download}
              title={t('admin.importData', 'Import Data')}
              description={t(
                'admin.importDataDesc',
                'Import data from JSON or CSV files. Supported CSV formats: Subscriptions, Documents.'
              )}
            >
              <ImportDataForm />
            </SettingsSection>
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}
