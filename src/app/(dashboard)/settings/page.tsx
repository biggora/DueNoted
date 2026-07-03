'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Save, User, Bell, Lock, Upload } from 'lucide-react';
import { DocumentTypesSettings } from '@/components/settings/document-types-settings';
import ContentBlock from '@/components/ui/content-block';
import { ProfileSettings } from '@/components/settings/profile-settings';
import { NotificationPreferences } from '@/components/settings/notification-preferences';
import { PasswordChange } from '@/components/settings/password-change';
import { DataExport } from '@/components/settings/data-export';
import { ImportDataForm } from '@/components/settings/import-data-form';
import { ApiKeysSettings } from '@/components/settings/api-keys-settings';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PageHeader } from '@/components/shared/page-header';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import { UserThemes, type LocaleCode } from '@/config';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import type { NotificationWebhookEvent, NotificationWebhookPublic } from '@/types';

interface SubscriptionReminderDefault {
  leadTime: number;
  repeat: string;
}

interface DocumentReminderDefault {
  leadTime: string;
  repeat: string;
}

interface UserSettings {
  name: string;
  locale: string;
  theme: string;
  currency: string;
  defaultReminderDays: number[];
  defaultSubscriptionReminder: SubscriptionReminderDefault;
  defaultDocumentReminder: DocumentReminderDefault;
  notificationWebhook: NotificationWebhookPublic & {
    secret: string;
  };
}

const DEFAULT_NOTIFICATION_WEBHOOK: NotificationWebhookPublic = {
  enabled: false,
  url: '',
  hasSecret: false,
  events: ['reminder', 'subscription', 'document'],
};

export default function SettingsPage() {
  const { t, setLocale, locale: currentLocale } = useLocale();
  useDocumentTitle(t('settings.title', 'Settings'));
  const { user, isLoading, updateProfile } = useAuth();

  // Derive initial settings from user data
  const getInitialSettings = (): UserSettings => ({
    name: user?.name || '',
    locale: user?.locale || 'ru',
    theme: user?.theme || UserThemes.SYSTEM,
    currency: user?.currency || DEFAULT_CURRENCY,
    defaultReminderDays: user?.defaultReminderDays || [30, 7, 1],
    defaultSubscriptionReminder: user?.defaultSubscriptionReminder || {
      leadTime: 3,
      repeat: 'once_daily',
    },
    defaultDocumentReminder: user?.defaultDocumentReminder || {
      leadTime: '3m',
      repeat: 'weekly',
    },
    notificationWebhook: {
      ...(user?.notificationWebhook || DEFAULT_NOTIFICATION_WEBHOOK),
      events:
        user?.notificationWebhook?.events ||
        (DEFAULT_NOTIFICATION_WEBHOOK.events as NotificationWebhookEvent[]),
      secret: '',
    },
  });

  const [settings, setSettings] = useState<UserSettings>(getInitialSettings);

  const [isSaving, setIsSaving] = useState(false);

  // Update settings when user data changes
  useEffect(() => {
    if (user) {
      // Re-sync editable form state whenever the underlying user profile changes
      // (e.g. initial load, after save). Derived state requires an effect here.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSettings(getInitialSettings());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    user?.name,
    user?.locale,
    user?.theme,
    user?.currency,
    user?.defaultReminderDays,
    user?.defaultSubscriptionReminder,
    user?.defaultDocumentReminder,
    user?.notificationWebhook,
  ]);

  const handleSave = async () => {
    setIsSaving(true);
    const result = await updateProfile(settings as unknown as Record<string, unknown>);
    if (result.success) {
      toast.success(t('settings.success', 'Settings saved successfully'));
      if (settings.locale !== currentLocale) {
        setLocale(settings.locale as LocaleCode);
      }
    } else {
      toast.error(result.message || t('settings.error', 'Failed to save settings'));
    }
    setIsSaving(false);
  };

  const updateSettings = (updates: Partial<UserSettings>) => {
    setSettings({ ...settings, ...updates });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('settings.title', 'Settings')}
        description={t('settings.subtitle', 'Manage your preferences')}
      />

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Main Content */}
        <div className="space-y-8">
          {/* Profile Settings */}
          <ContentBlock
            icon={<User className="h-5 w-5" />}
            title={t('settings.profileSettings', 'Profile Settings')}
            contentClassName="space-y-6"
          >
            <ProfileSettings
              name={settings.name}
              locale={settings.locale}
              theme={settings.theme}
              currency={settings.currency}
              onChange={updateSettings}
            />
            <Button onClick={handleSave} disabled={isSaving} className="w-full">
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t('settings.saving', 'Saving...')}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {t('settings.save', 'Save Settings')}
                </>
              )}
            </Button>
          </ContentBlock>

          {/* Notification Preferences */}
          <ContentBlock
            id="notification-settings"
            icon={<Bell className="h-5 w-5" />}
            title={t('notifications.preferences', 'Notification Preferences')}
            description={t(
              'settings.reminderRulesDesc',
              'Configure default reminder settings for new subscriptions and documents.'
            )}
            contentClassName="space-y-6"
          >
            <NotificationPreferences
              subscriptionReminder={settings.defaultSubscriptionReminder}
              documentReminder={settings.defaultDocumentReminder}
              reminderDays={settings.defaultReminderDays}
              notificationWebhook={settings.notificationWebhook}
              onSubscriptionReminderChange={(value) =>
                updateSettings({ defaultSubscriptionReminder: value })
              }
              onDocumentReminderChange={(value) =>
                updateSettings({ defaultDocumentReminder: value })
              }
              onReminderDaysChange={(days) => updateSettings({ defaultReminderDays: days })}
              onNotificationWebhookChange={(value) =>
                updateSettings({ notificationWebhook: value })
              }
            />
            <Button onClick={handleSave} disabled={isSaving} className="w-full">
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t('settings.saving', 'Saving...')}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {t('settings.save', 'Save Settings')}
                </>
              )}
            </Button>
          </ContentBlock>

          {/* Change Password */}
          <ContentBlock
            icon={<Lock className="h-5 w-5" />}
            title={t('settings.changePassword', 'Change Password')}
            contentClassName="space-y-6"
          >
            <PasswordChange />
          </ContentBlock>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          <ApiKeysSettings />
          <ContentBlock
            icon={<Upload className="h-5 w-5" />}
            title={t('settings.dataManagement', 'Data Management')}
            contentClassName="space-y-6"
          >
            <DataExport />
            <div className="border-t pt-6 space-y-4">
              <div>
                <h3 className="font-medium text-foreground">
                  {t('admin.importData', 'Import Data')}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {t(
                    'admin.importDataDesc',
                    'Import data from JSON or CSV files. Supported CSV formats: Subscriptions, Documents.'
                  )}
                </p>
              </div>
              <ImportDataForm />
            </div>
          </ContentBlock>
        </div>
      </div>

      {/* Document Types Settings - Full Width */}
      <DocumentTypesSettings />
    </div>
  );
}
