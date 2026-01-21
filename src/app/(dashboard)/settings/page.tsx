'use client';

import { useState, useEffect } from 'react';
import { CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Loader2,
  Save,
  User,
  Moon,
  Sun,
  Monitor,
  Globe,
  DollarSign,
  Lock,
  Bell,
  Plus,
  X,
  Download,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DocumentTypesSettings } from '@/components/settings/document-types-settings';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PageHeader } from '@/components/shared/page-header';
import { PasswordStrengthIndicator } from '@/components/shared/password-strength-indicator';
import {
  CURRENCY_OPTIONS,
  LOCALE_OPTIONS,
  THEME_OPTIONS,
  UserThemes,
  SUBSCRIPTION_REMINDER_DAYS_OPTIONS,
  SUBSCRIPTION_REMINDER_REPEAT_OPTIONS,
  DOCUMENT_REMINDER_LEAD_TIME_OPTIONS,
  DOCUMENT_REMINDER_REPEAT_OPTIONS,
} from '@/config';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import { toast } from 'sonner';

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

interface PasswordChange {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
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
  const [newReminderDay, setNewReminderDay] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [passwordChange, setPasswordChange] = useState<PasswordChange>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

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
      console.error('Failed to fetch user settings:', error);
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
        // Sync local UI locale if it changed
        if (settings.locale !== currentLocale) {
          setLocale(settings.locale as 'ru' | 'en');
        }
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error(t('settings.error', 'Failed to save settings'));
    } finally {
      setIsSaving(false);
    }
  };

  const addReminderDay = () => {
    const day = parseInt(newReminderDay, 10);
    if (isNaN(day) || day < 0 || day > 365) return;
    if (settings.defaultReminderDays.includes(day)) return;

    setSettings({
      ...settings,
      defaultReminderDays: [...settings.defaultReminderDays, day].sort((a, b) => b - a),
    });
    setNewReminderDay('');
  };

  const removeReminderDay = (day: number) => {
    setSettings({
      ...settings,
      defaultReminderDays: settings.defaultReminderDays.filter((d) => d !== day),
    });
  };

  const handlePasswordChange = async () => {
    if (passwordChange.newPassword !== passwordChange.confirmPassword) {
      toast.error(t('settings.passwordMismatch', 'Passwords do not match'));
      return;
    }

    if (passwordChange.newPassword.length < 6) {
      toast.error(t('settings.passwordLength', 'Password must be at least 6 characters'));
      return;
    }

    setIsChangingPassword(true);
    try {
      const response = await fetch('/api/auth/me/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordChange.currentPassword,
          newPassword: passwordChange.newPassword,
        }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('settings.passwordSuccess', 'Password changed successfully'));
        setPasswordChange({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        toast.error(data.message || t('settings.passwordError', 'Failed to change password'));
      }
    } catch (error) {
      console.error('Failed to change password:', error);
      toast.error(t('settings.passwordError', 'Failed to change password'));
    } finally {
      setIsChangingPassword(false);
    }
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
      {/* Header */}
      <PageHeader
        title={t('settings.title', 'Settings')}
        description={t('settings.subtitle', 'Manage your preferences')}
      />

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Profile Settings */}
          <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
            <div className="px-6 py-5 border-b border-border">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <User className="h-5 w-5" />
                {t('settings.profileSettings', 'Profile Settings')}
              </h2>
            </div>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">{t('settings.name', 'Name')}</Label>
                <Input
                  id="name"
                  value={settings.name}
                  onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                  placeholder={t('settings.namePlaceholder', 'Your name')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="locale" className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  {t('settings.language', 'Language')}
                </Label>
                <Select
                  value={settings.locale}
                  onValueChange={(value) => setSettings({ ...settings, locale: value })}
                >
                  <SelectTrigger id="locale" className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCALE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="theme" className="flex items-center gap-2">
                  <Monitor className="h-4 w-4" />
                  {t('settings.theme', 'Theme')}
                </Label>
                <Select
                  value={settings.theme}
                  onValueChange={(value) => setSettings({ ...settings, theme: value })}
                >
                  <SelectTrigger id="theme" className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {THEME_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          {option.value === UserThemes.LIGHT && <Sun className="h-4 w-4" />}
                          {option.value === UserThemes.DARK && <Moon className="h-4 w-4" />}
                          {option.value === UserThemes.SYSTEM && <Monitor className="h-4 w-4" />}
                          {t(option.labelKey)}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  {t('settings.currency', 'Currency')}
                </Label>
                <Select
                  value={settings.currency}
                  onValueChange={(value) => setSettings({ ...settings, currency: value })}
                >
                  <SelectTrigger id="currency" className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCY_OPTIONS.map((currency) => (
                      <SelectItem key={currency.value} value={currency.value}>
                        {t(currency.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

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
            </CardContent>
          </div>

          {/* Notification Preferences */}
          <div
            id="notification-settings"
            className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden scroll-mt-6"
          >
            <div className="px-6 py-5 border-b border-border">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Bell className="h-5 w-5" />
                {t('notifications.preferences', 'Notification Preferences')}
              </h2>
            </div>
            <CardContent className="p-6 space-y-6">
              <p className="text-sm text-muted-foreground">
                {t(
                  'settings.reminderRulesDesc',
                  'Configure default reminder settings for new subscriptions and documents. These will be applied automatically but can be overridden when creating individual items.'
                )}
              </p>

              {/* Subscription Defaults */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium">{t('subscriptions.title', 'Subscriptions')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sub-days-before">
                      {t('reminders.daysBeforeLabel', 'Days Before')}
                    </Label>
                    <Select
                      value={settings.defaultSubscriptionReminder.leadTime.toString()}
                      onValueChange={(value) =>
                        setSettings({
                          ...settings,
                          defaultSubscriptionReminder: {
                            ...settings.defaultSubscriptionReminder,
                            leadTime: parseInt(value, 10),
                          },
                        })
                      }
                    >
                      <SelectTrigger id="sub-days-before" className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SUBSCRIPTION_REMINDER_DAYS_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value.toString()}>
                            {opt.value}{' '}
                            {opt.value === 1
                              ? t('settings.day', 'day')
                              : t('settings.days', 'days')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sub-repeat">{t('reminders.repeat.label', 'Repeat')}</Label>
                    <Select
                      value={settings.defaultSubscriptionReminder.repeat}
                      onValueChange={(value) =>
                        setSettings({
                          ...settings,
                          defaultSubscriptionReminder: {
                            ...settings.defaultSubscriptionReminder,
                            repeat: value,
                          },
                        })
                      }
                    >
                      <SelectTrigger id="sub-repeat" className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SUBSCRIPTION_REMINDER_REPEAT_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {t(opt.labelKey)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Document Defaults */}
              <div className="space-y-3 border-t pt-4">
                <h3 className="text-sm font-medium">{t('documents.title', 'Documents')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="doc-lead-time">
                      {t('reminders.leadTime.label', 'Lead Time')}
                    </Label>
                    <Select
                      value={settings.defaultDocumentReminder.leadTime}
                      onValueChange={(value) =>
                        setSettings({
                          ...settings,
                          defaultDocumentReminder: {
                            ...settings.defaultDocumentReminder,
                            leadTime: value,
                          },
                        })
                      }
                    >
                      <SelectTrigger id="doc-lead-time" className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_REMINDER_LEAD_TIME_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {t(opt.labelKey)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="doc-repeat">{t('reminders.repeat.label', 'Repeat')}</Label>
                    <Select
                      value={settings.defaultDocumentReminder.repeat}
                      onValueChange={(value) =>
                        setSettings({
                          ...settings,
                          defaultDocumentReminder: {
                            ...settings.defaultDocumentReminder,
                            repeat: value,
                          },
                        })
                      }
                    >
                      <SelectTrigger id="doc-repeat" className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_REMINDER_REPEAT_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {t(opt.labelKey)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Legacy Reminder Days (for backward compatibility) */}
              <details className="group">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground list-none flex items-center gap-2">
                  <span className="group-open:rotate-90 transition-transform">▶</span>
                  {t('settings.legacyReminderDays', 'Legacy Reminder Days (Optional)')}
                </summary>
                <div className="mt-4 space-y-4 pl-4">
                  <p className="text-xs text-muted-foreground">
                    {t(
                      'settings.legacyReminderDaysDesc',
                      'Additional custom reminder days. The main settings above are recommended.'
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {settings.defaultReminderDays.map((day) => (
                      <Badge
                        key={day}
                        variant="secondary"
                        className="flex items-center gap-1 px-3 py-1"
                      >
                        {day} {day === 1 ? t('settings.day', 'day') : t('settings.days', 'days')}
                        <button
                          type="button"
                          onClick={() => removeReminderDay(day)}
                          className="ml-1 hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                    {settings.defaultReminderDays.length === 0 && (
                      <span className="text-sm text-muted-foreground">
                        {t('settings.noRules', 'No reminder rules set')}
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="0"
                      max="365"
                      value={newReminderDay}
                      onChange={(e) => setNewReminderDay(e.target.value)}
                      placeholder={t('settings.daysBefore', 'Days before')}
                      className="w-32 bg-background"
                      onKeyDown={(e) => e.key === 'Enter' && addReminderDay()}
                    />
                    <Button type="button" variant="outline" size="icon" onClick={addReminderDay}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </details>
            </CardContent>
          </div>

          {/* Change Password */}
          <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
            <div className="px-6 py-5 border-b border-border">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Lock className="h-5 w-5" />
                {t('settings.changePassword', 'Change Password')}
              </h2>
            </div>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">
                  {t('settings.currentPassword', 'Current Password')}
                </Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={passwordChange.currentPassword}
                  onChange={(e) =>
                    setPasswordChange({ ...passwordChange, currentPassword: e.target.value })
                  }
                  placeholder={t('settings.enterCurrentPassword')}
                  className="bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="newPassword">{t('settings.newPassword', 'New Password')}</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordChange.newPassword}
                  onChange={(e) =>
                    setPasswordChange({ ...passwordChange, newPassword: e.target.value })
                  }
                  placeholder={t('settings.enterNewPassword')}
                  className="bg-background"
                />
                <PasswordStrengthIndicator password={passwordChange.newPassword} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">
                  {t('settings.confirmPassword', 'Confirm New Password')}
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordChange.confirmPassword}
                  onChange={(e) =>
                    setPasswordChange({ ...passwordChange, confirmPassword: e.target.value })
                  }
                  placeholder={t('settings.confirmNewPassword')}
                  className="bg-background"
                />
              </div>

              <div className="pt-4">
                <Button
                  onClick={handlePasswordChange}
                  disabled={isChangingPassword}
                  className="w-full"
                >
                  {isChangingPassword ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {t('settings.changing', 'Changing...')}
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 mr-2" />
                      {t('settings.changePassword', 'Change Password')}
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Data Management */}
          <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
            <div className="px-6 py-5 border-b border-border">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Download className="h-5 w-5" />
                {t('settings.dataManagement', 'Data Management')}
              </h2>
            </div>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium text-foreground">
                    {t('settings.exportAll', 'Export All Data')}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t('settings.exportAllDesc', 'Download all your data as a JSON file.')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => (window.location.href = '/api/export/json')}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {t('settings.exportJson', 'Export JSON')}
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-medium text-foreground">
                    {t('settings.exportSubs', 'Export Subscriptions')}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t('settings.exportSubsDesc', 'Download subscriptions as a CSV file.')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => (window.location.href = '/api/export/csv?type=subscriptions')}
                >
                  <DollarSign className="h-4 w-4 mr-2" />
                  {t('settings.exportCsv', 'Export CSV')}
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-medium text-foreground">
                    {t('settings.exportDocs', 'Export Documents')}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t('settings.exportDocsDesc', 'Download documents as a CSV file.')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => (window.location.href = '/api/export/csv?type=documents')}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {t('settings.exportCsv', 'Export CSV')}
                </Button>
              </div>
            </CardContent>
          </div>
        </div>
      </div>

      {/* Document Types Settings - Full Width */}
      <DocumentTypesSettings />
    </div>
  );
}
