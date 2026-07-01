'use client';

import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Plus, Send, X } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { toast } from 'sonner';
import {
  SUBSCRIPTION_REMINDER_DAYS_OPTIONS,
  SUBSCRIPTION_REMINDER_REPEAT_OPTIONS,
  DOCUMENT_REMINDER_LEAD_TIME_OPTIONS,
  DOCUMENT_REMINDER_REPEAT_OPTIONS,
} from '@/config';
import type { NotificationWebhookEvent, NotificationWebhookPublic } from '@/types';

interface SubscriptionReminderDefault {
  leadTime: number;
  repeat: string;
}

interface DocumentReminderDefault {
  leadTime: string;
  repeat: string;
}

interface NotificationPreferencesProps {
  subscriptionReminder: SubscriptionReminderDefault;
  documentReminder: DocumentReminderDefault;
  onSubscriptionReminderChange: (value: SubscriptionReminderDefault) => void;
  onDocumentReminderChange: (value: DocumentReminderDefault) => void;
  reminderDays: number[];
  onReminderDaysChange: (days: number[]) => void;
  notificationWebhook: NotificationWebhookPublic & {
    secret: string;
  };
  onNotificationWebhookChange: (
    value: NotificationWebhookPublic & {
      secret: string;
    }
  ) => void;
}

const webhookEvents: Array<{ id: NotificationWebhookEvent; labelKey: string; fallback: string }> = [
  { id: 'reminder', labelKey: 'settings.personalWebhook.events.reminder', fallback: 'Reminder' },
  {
    id: 'subscription',
    labelKey: 'settings.personalWebhook.events.subscription',
    fallback: 'Subscription',
  },
  { id: 'document', labelKey: 'settings.personalWebhook.events.document', fallback: 'Document' },
];

export function NotificationPreferences({
  subscriptionReminder,
  documentReminder,
  onSubscriptionReminderChange,
  onDocumentReminderChange,
  reminderDays,
  onReminderDaysChange,
  notificationWebhook,
  onNotificationWebhookChange,
}: NotificationPreferencesProps) {
  const { t } = useLocale();
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);

  const addReminderDay = (day: number) => {
    if (reminderDays.includes(day)) return;
    onReminderDaysChange([...reminderDays, day].sort((a, b) => b - a));
  };

  const removeReminderDay = (day: number) => {
    onReminderDaysChange(reminderDays.filter((d) => d !== day));
  };

  const updateNotificationWebhook = (
    updates: Partial<
      NotificationWebhookPublic & {
        secret: string;
      }
    >
  ) => {
    onNotificationWebhookChange({
      ...notificationWebhook,
      ...updates,
    });
  };

  const toggleWebhookEvent = (eventId: NotificationWebhookEvent) => {
    const nextEvents = notificationWebhook.events.includes(eventId)
      ? notificationWebhook.events.filter((event) => event !== eventId)
      : [...notificationWebhook.events, eventId];

    updateNotificationWebhook({ events: nextEvents });
  };

  const handleSendTest = async () => {
    setIsTestingWebhook(true);

    try {
      const response = await fetch('/api/auth/me/webhook/test', {
        method: 'POST',
      });
      const payload = await response.json();
      const testResult = payload?.data;

      if (response.ok && testResult?.success) {
        toast.success(
          t(
            'settings.personalWebhook.testSuccess',
            {
              statusCode: String(testResult.statusCode ?? response.status),
            },
            'Test webhook sent successfully (HTTP {statusCode})'
          )
        );
        return;
      }

      toast.error(
        payload?.message ||
          payload?.error ||
          t('settings.personalWebhook.testError', 'Failed to send test webhook')
      );
    } catch {
      toast.error(t('settings.personalWebhook.testError', 'Failed to send test webhook'));
    } finally {
      setIsTestingWebhook(false);
    }
  };

  return (
    <>
      {/* Subscription Defaults */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">{t('subscriptions.title', 'Subscriptions')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="sub-days-before">{t('reminders.daysBeforeLabel', 'Days Before')}</Label>
            <Select
              value={subscriptionReminder.leadTime.toString()}
              onValueChange={(value) =>
                onSubscriptionReminderChange({
                  ...subscriptionReminder,
                  leadTime: parseInt(value, 10),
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
                    {opt.value === 1 ? t('settings.day', 'day') : t('settings.days', 'days')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sub-repeat">{t('reminders.repeat.label', 'Repeat')}</Label>
            <Select
              value={subscriptionReminder.repeat}
              onValueChange={(value) =>
                onSubscriptionReminderChange({ ...subscriptionReminder, repeat: value })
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
            <Label htmlFor="doc-lead-time">{t('reminders.leadTime.label', 'Lead Time')}</Label>
            <Select
              value={documentReminder.leadTime}
              onValueChange={(value) =>
                onDocumentReminderChange({ ...documentReminder, leadTime: value })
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
              value={documentReminder.repeat}
              onValueChange={(value) =>
                onDocumentReminderChange({ ...documentReminder, repeat: value })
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

      <div className="space-y-4 border-t pt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-medium">
              {t('settings.personalWebhook.title', 'Personal Webhook')}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t(
                'settings.personalWebhook.description',
                'Send your own reminder, subscription, and document events to a private webhook endpoint.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="personal-webhook-enabled"
              checked={notificationWebhook.enabled}
              onCheckedChange={(checked) => updateNotificationWebhook({ enabled: checked })}
            />
            <Label htmlFor="personal-webhook-enabled">
              {t('settings.personalWebhook.enable', 'Enable personal webhook')}
            </Label>
          </div>
        </div>

        <div className={!notificationWebhook.enabled ? 'pointer-events-none opacity-50' : ''}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="personal-webhook-url">
                {t('settings.personalWebhook.url', 'Webhook URL')}
              </Label>
              <Input
                id="personal-webhook-url"
                value={notificationWebhook.url}
                onChange={(event) => updateNotificationWebhook({ url: event.target.value })}
                placeholder={t(
                  'settings.personalWebhook.urlPlaceholder',
                  'https://hooks.example.com/...'
                )}
                className="bg-background"
                disabled={!notificationWebhook.enabled}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="personal-webhook-secret">
                {t('settings.personalWebhook.secret', 'Signing Secret')}
              </Label>
              <Input
                id="personal-webhook-secret"
                type="password"
                value={notificationWebhook.secret}
                onChange={(event) => updateNotificationWebhook({ secret: event.target.value })}
                placeholder={
                  notificationWebhook.hasSecret
                    ? t(
                        'settings.personalWebhook.secretConfiguredPlaceholder',
                        'Secret already configured. Leave blank to keep it.'
                      )
                    : t('settings.personalWebhook.secretPlaceholder', 'Optional signing secret')
                }
                className="bg-background"
                disabled={!notificationWebhook.enabled}
              />
              <p className="text-xs text-muted-foreground">
                {t(
                  'settings.personalWebhook.secretHint',
                  'The stored secret is never shown here. Leave this empty to keep the current value.'
                )}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-4">
            <Label>{t('settings.personalWebhook.eventsLabel', 'Event Types')}</Label>
            <div className="flex flex-wrap gap-4">
              {webhookEvents.map((event) => (
                <div key={event.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`personal-webhook-event-${event.id}`}
                    checked={notificationWebhook.events.includes(event.id)}
                    onCheckedChange={() => toggleWebhookEvent(event.id)}
                    disabled={!notificationWebhook.enabled}
                  />
                  <Label
                    htmlFor={`personal-webhook-event-${event.id}`}
                    className="cursor-pointer text-sm"
                    onClick={(clickEvent) => {
                      clickEvent.preventDefault();
                      toggleWebhookEvent(event.id);
                    }}
                  >
                    {t(event.labelKey, event.fallback)}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleSendTest}
              disabled={
                !notificationWebhook.enabled || !notificationWebhook.url.trim() || isTestingWebhook
              }
            >
              {isTestingWebhook ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {isTestingWebhook
                ? t('settings.personalWebhook.testing', 'Testing...')
                : t('settings.personalWebhook.sendTest', 'Send test')}
            </Button>
          </div>
        </div>
      </div>

      {/* Legacy Reminder Days */}
      <details className="group">
        <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground list-none flex items-center gap-2">
          <span className="group-open:rotate-90 transition-transform">▶</span>
          {t('settings.legacyReminderDays', 'Legacy Reminder Days (Optional)')}
        </summary>
        <LegacyReminderDays
          days={reminderDays}
          onAdd={addReminderDay}
          onRemove={removeReminderDay}
        />
      </details>
    </>
  );
}

interface LegacyReminderDaysProps {
  days: number[];
  onAdd: (day: number) => void;
  onRemove: (day: number) => void;
}

function LegacyReminderDays({ days, onAdd, onRemove }: LegacyReminderDaysProps) {
  const { t } = useLocale();
  const [newDay, setNewDay] = useState('');

  const handleAdd = () => {
    const day = parseInt(newDay, 10);
    if (isNaN(day) || day < 0 || day > 365) return;
    onAdd(day);
    setNewDay('');
  };

  return (
    <div className="mt-4 space-y-4 pl-4">
      <p className="text-xs text-muted-foreground">
        {t('settings.legacyReminderDaysDesc', 'Additional custom reminder days.')}
      </p>
      <div className="flex flex-wrap gap-2">
        {days.map((day) => (
          <Badge key={day} variant="secondary" className="flex items-center gap-1 px-3 py-1">
            {day} {day === 1 ? t('settings.day', 'day') : t('settings.days', 'days')}
            <button
              type="button"
              onClick={() => onRemove(day)}
              className="ml-1 hover:text-destructive"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        {days.length === 0 && (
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
          value={newDay}
          onChange={(e) => setNewDay(e.target.value)}
          placeholder={t('settings.daysBefore', 'Days before')}
          className="w-32 bg-background"
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <Button type="button" variant="outline" size="icon" onClick={handleAdd}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
