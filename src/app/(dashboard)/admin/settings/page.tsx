'use client';

import { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Mail, Webhook, Bell, RotateCw, MessageSquare } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SmtpConfigForm } from '@/components/forms/smtp-config-form';
import { WebhookConfigForm } from '@/components/forms/webhook-config-form';
import { ReminderDefaultsForm } from '@/components/forms/reminder-defaults-form';
import { AppriseConfigForm } from '@/components/forms/apprise-config-form';
import { ImportDataForm } from '@/components/settings/import-data-form';
import ContentBlock from '@/components/ui/content-block';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PageHeader } from '@/components/shared/page-header';

import { useSettings } from '@/hooks/use-settings';
import { SmtpConfigFormProps } from '@/components/forms/smtp-config-form';
import { WebhookConfigFormProps } from '@/components/forms/webhook-config-form';
import { AppriseConfigFormProps } from '@/components/forms/apprise-config-form';

export default function AdminSettingsPage() {
  const { t } = useLocale();
  useDocumentTitle(t('admin.systemSettings', 'System Settings'));

  const { adminSettings, isLoadingAdminSettings, fetchAdminSettings } = useSettings();

  useEffect(() => {
    fetchAdminSettings();
  }, [fetchAdminSettings]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('admin.systemSettings', 'System Settings')}
        description={t('admin.manageSettings', 'Manage system configuration')}
      >
        <Button
          variant="outline"
          size="sm"
          onClick={fetchAdminSettings}
          disabled={isLoadingAdminSettings}
        >
          <RotateCw className={cn('h-4 w-4 mr-2', isLoadingAdminSettings && 'animate-spin')} />
          {t('actions.refresh', 'Refresh')}
        </Button>
      </PageHeader>

      {isLoadingAdminSettings ? (
        <div className="flex justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : adminSettings ? (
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
            <TabsTrigger value="apprise">
              <MessageSquare className="h-4 w-4 mr-2" />
              {t('admin.apprise.title', 'Apprise')}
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
            <ContentBlock
              icon={<Mail className="h-5 w-5" />}
              title={t('admin.smtpTitle', 'Email Configuration (SMTP)')}
              description={t('admin.smtpDesc', 'SMTP settings for sending email notifications')}
            >
              <SmtpConfigForm
                initialData={adminSettings.smtp as unknown as SmtpConfigFormProps['initialData']}
                onSave={fetchAdminSettings}
              />
            </ContentBlock>
          </TabsContent>

          <TabsContent value="webhook">
            <ContentBlock
              icon={<Webhook className="h-5 w-5" />}
              title={t('admin.webhook.title', 'Webhook Configuration')}
              description={t(
                'admin.webhook.desc',
                'Global webhook URL for sending notifications. Used when reminders do not have a custom webhook URL.'
              )}
            >
              <WebhookConfigForm
                initialData={
                  adminSettings.webhook as unknown as WebhookConfigFormProps['initialData']
                }
                onSave={fetchAdminSettings}
              />
            </ContentBlock>
          </TabsContent>

          <TabsContent value="apprise">
            <ContentBlock
              icon={<MessageSquare className="h-5 w-5" />}
              title={t('admin.apprise.title', 'Apprise Configuration')}
              description={t(
                'admin.apprise.desc',
                'Apprise API configuration for sending multi-platform notifications.'
              )}
            >
              <AppriseConfigForm
                initialData={
                  adminSettings.apprise as unknown as AppriseConfigFormProps['initialData']
                }
                onSave={fetchAdminSettings}
              />
            </ContentBlock>
          </TabsContent>

          <TabsContent value="reminder-defaults">
            <ContentBlock
              icon={<Bell className="h-5 w-5" />}
              title={t('admin.reminderDefaults.title', 'Default Reminder Rules')}
              description={t(
                'admin.reminderDefaults.desc',
                'Configure default reminder settings for new subscriptions and documents.'
              )}
            >
              <ReminderDefaultsForm
                initialData={adminSettings.reminderDefaults}
                onSave={fetchAdminSettings}
              />
            </ContentBlock>
          </TabsContent>

          <TabsContent value="import">
            <ContentBlock
              icon={<Download className="h-5 w-5" />}
              title={t('admin.importData', 'Import Data')}
              description={t(
                'admin.importDataDesc',
                'Import data from JSON or CSV files. Supported CSV formats: Subscriptions, Documents.'
              )}
            >
              <ImportDataForm />
            </ContentBlock>
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}
