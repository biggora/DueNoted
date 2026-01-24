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
import { useAuth } from '@/hooks/use-auth';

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
  });

  const [settings, setSettings] = useState<UserSettings>(getInitialSettings);

  const [isSaving, setIsSaving] = useState(false);

  // Update settings when user data changes
  useEffect(() => {
    if (user) {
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
