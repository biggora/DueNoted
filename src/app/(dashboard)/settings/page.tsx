'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Save, User, Bell, Lock, Download } from 'lucide-react';
import { DocumentTypesSettings } from '@/components/settings/document-types-settings';
import { SettingsSection } from '@/components/settings/settings-section';
import { ProfileSettings } from '@/components/settings/profile-settings';
import { NotificationPreferences } from '@/components/settings/notification-preferences';
import { PasswordChange } from '@/components/settings/password-change';
import { DataExport } from '@/components/settings/data-export';
import { ApiKeysSettings } from '@/components/settings/api-keys-settings';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PageHeader } from '@/components/shared/page-header';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import { UserThemes, type LocaleCode } from '@/config';
import { toast } from 'sonner';
import { clientLogger } from '@/lib/client-logger';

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
}

export default function SettingsPage() {
  const { t, setLocale, locale: currentLocale } = useLocale();
  useDocumentTitle(t('settings.title', 'Settings'));

  const [settings, setSettings] = useState<UserSettings>({
    name: '',
    locale: 'ru',
    theme: UserThemes.SYSTEM,
    currency: DEFAULT_CURRENCY,
    defaultReminderDays: [30, 7, 1],
    defaultSubscriptionReminder: { leadTime: 3, repeat: 'once_daily' },
    defaultDocumentReminder: { leadTime: '3m', repeat: 'weekly' },
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchUserSettings();
  }, []);

  const fetchUserSettings = async () => {
    try {
      const response = await fetch('/api/auth/me');
      const data = await response.json();
      if (data.success) {
        setSettings({
          name: data.data.name,
          locale: data.data.locale,
          theme: data.data.theme,
          currency: data.data.currency,
          defaultReminderDays: data.data.defaultReminderDays || [30, 7, 1],
          defaultSubscriptionReminder: data.data.defaultSubscriptionReminder || {
            leadTime: 3,
            repeat: 'once_daily',
          },
          defaultDocumentReminder: data.data.defaultDocumentReminder || {
            leadTime: '3m',
            repeat: 'weekly',
          },
        });
      }
    } catch (error) {
      clientLogger.error('Failed to fetch user settings', { context: 'SettingsPage', error });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('settings.success', 'Settings saved successfully'));
        if (settings.locale !== currentLocale) {
          setLocale(settings.locale as LocaleCode);
        }
      }
    } catch (error) {
      clientLogger.error('Failed to save settings', { context: 'SettingsPage', error });
      toast.error(t('settings.error', 'Failed to save settings'));
    } finally {
      setIsSaving(false);
    }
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
          <SettingsSection icon={User} title={t('settings.profileSettings', 'Profile Settings')}>
            <ProfileSettings
              name={settings.name}
              locale={settings.locale}
              theme={settings.theme}
              currency={settings.currency}
              onChange={updateSettings}
            />
            <div className="pt-4">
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
            </div>
          </SettingsSection>

          {/* Notification Preferences */}
          <SettingsSection
            id="notification-settings"
            icon={Bell}
            title={t('notifications.preferences', 'Notification Preferences')}
          >
            <NotificationPreferences
              subscriptionReminder={settings.defaultSubscriptionReminder}
              documentReminder={settings.defaultDocumentReminder}
              reminderDays={settings.defaultReminderDays}
              onSubscriptionReminderChange={(value) =>
                updateSettings({ defaultSubscriptionReminder: value })
              }
              onDocumentReminderChange={(value) =>
                updateSettings({ defaultDocumentReminder: value })
              }
              onReminderDaysChange={(days) => updateSettings({ defaultReminderDays: days })}
            />
          </SettingsSection>

          {/* Change Password */}
          <SettingsSection icon={Lock} title={t('settings.changePassword', 'Change Password')}>
            <PasswordChange />
          </SettingsSection>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          <ApiKeysSettings />
          <SettingsSection icon={Download} title={t('settings.dataManagement', 'Data Management')}>
            <DataExport />
          </SettingsSection>
        </div>
      </div>

      {/* Document Types Settings - Full Width */}
      <DocumentTypesSettings />
    </div>
  );
}
