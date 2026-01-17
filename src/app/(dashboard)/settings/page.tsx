'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

interface UserSettings {
  name: string;
  locale: string;
  theme: string;
  currency: string;
  defaultReminderDays: number[];
}

interface PasswordChange {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function SettingsPage() {
  const { t } = useLocale();
  const [settings, setSettings] = useState<UserSettings>({
    name: '',
    locale: 'ru',
    theme: 'system',
    currency: 'RUB',
    defaultReminderDays: [30, 7, 1],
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
        alert(t('settings.success', 'Settings saved successfully'));
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert(t('settings.error', 'Failed to save settings'));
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
      alert(t('settings.passwordMismatch', 'Passwords do not match'));
      return;
    }

    if (passwordChange.newPassword.length < 6) {
      alert(t('settings.passwordLength', 'Password must be at least 6 characters'));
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
        alert(t('settings.passwordSuccess', 'Password changed successfully'));
        setPasswordChange({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        alert(data.message || t('settings.passwordError', 'Failed to change password'));
      }
    } catch (error) {
      console.error('Failed to change password:', error);
      alert(t('settings.passwordError', 'Failed to change password'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('settings.title', 'Settings')}</h1>
        <p className="text-muted-foreground">{t('settings.subtitle', 'Manage your preferences')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            {t('settings.profileSettings', 'Profile Settings')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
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
              <SelectTrigger id="locale">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ru">Русский</SelectItem>
                <SelectItem value="en">English</SelectItem>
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
              <SelectTrigger id="theme">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">
                  <div className="flex items-center gap-2">
                    <Sun className="h-4 w-4" />
                    {t('settings.light', 'Light')}
                  </div>
                </SelectItem>
                <SelectItem value="dark">
                  <div className="flex items-center gap-2">
                    <Moon className="h-4 w-4" />
                    {t('settings.dark', 'Dark')}
                  </div>
                </SelectItem>
                <SelectItem value="system">
                  <div className="flex items-center gap-2">
                    <Monitor className="h-4 w-4" />
                    {t('settings.system', 'System')}
                  </div>
                </SelectItem>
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
              <SelectTrigger id="currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RUB">RUB - Russian Ruble</SelectItem>
                <SelectItem value="USD">USD - US Dollar</SelectItem>
                <SelectItem value="EUR">EUR - Euro</SelectItem>
                <SelectItem value="GBP">GBP - British Pound</SelectItem>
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
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            {t('settings.reminderRules', 'Default Reminder Rules')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {t(
              'settings.reminderRulesDesc',
              'Set default reminder days for new subscriptions and documents. Reminders will be created automatically.'
            )}
          </p>

          <div className="flex flex-wrap gap-2">
            {settings.defaultReminderDays.map((day) => (
              <Badge key={day} variant="secondary" className="flex items-center gap-1 px-3 py-1">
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
              className="w-32"
              onKeyDown={(e) => e.key === 'Enter' && addReminderDay()}
            />
            <Button type="button" variant="outline" size="icon" onClick={addReminderDay}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            {t('settings.changePassword', 'Change Password')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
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
              placeholder={t('settings.currentPassword', 'Enter current password')} // I will overwrite this placeholder if I want translations for placeholders too, but reuse currentPassword key is OK for now if key is just "Current Password". Actually I should probably have placeholder specific. I'll use same key or hardcoded fallback.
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
              placeholder={t('settings.newPassword', 'Enter new password')}
            />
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
              placeholder={t('settings.confirmPassword', 'Confirm new password')}
            />
          </div>

          <div className="pt-4">
            <Button onClick={handlePasswordChange} disabled={isChangingPassword} className="w-full">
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
      </Card>

      <DocumentTypesSettings />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="h-5 w-5" />
            {t('settings.dataManagement', 'Data Management')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">{t('settings.exportAll', 'Export All Data')}</h3>
                <p className="text-sm text-muted-foreground">
                  {t('settings.exportAllDesc', 'Download all your data as a JSON file.')}
                </p>
              </div>
              <Button variant="outline" onClick={() => (window.location.href = '/api/export/json')}>
                <Download className="h-4 w-4 mr-2" />
                {t('settings.exportJson', 'Export JSON')}
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">{t('settings.exportSubs', 'Export Subscriptions')}</h3>
                <p className="text-sm text-muted-foreground">
                  {t('settings.exportSubsDesc', 'Download subscriptions as a CSV file.')}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => (window.location.href = '/api/export/csv?type=subscriptions')}
              >
                <DollarSign className="h-4 w-4 mr-2" />
                {t('settings.exportCsv', 'Export CSV')}
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">{t('settings.exportDocs', 'Export Documents')}</h3>
                <p className="text-sm text-muted-foreground">
                  {t('settings.exportDocsDesc', 'Download documents as a CSV file.')}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => (window.location.href = '/api/export/csv?type=documents')}
              >
                <Globe className="h-4 w-4 mr-2" />
                {t('settings.exportCsv', 'Export CSV')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
