'use client';

import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, X } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import {
  SUBSCRIPTION_REMINDER_DAYS_OPTIONS,
  SUBSCRIPTION_REMINDER_REPEAT_OPTIONS,
  DOCUMENT_REMINDER_LEAD_TIME_OPTIONS,
  DOCUMENT_REMINDER_REPEAT_OPTIONS,
} from '@/config';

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
}

export function NotificationPreferences({
  subscriptionReminder,
  documentReminder,
  onSubscriptionReminderChange,
  onDocumentReminderChange,
  reminderDays,
  onReminderDaysChange,
}: NotificationPreferencesProps) {
  const { t } = useLocale();

  const addReminderDay = (day: number) => {
    if (reminderDays.includes(day)) return;
    onReminderDaysChange([...reminderDays, day].sort((a, b) => b - a));
  };

  const removeReminderDay = (day: number) => {
    onReminderDaysChange(reminderDays.filter((d) => d !== day));
  };

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {t(
          'settings.reminderRulesDesc',
          'Configure default reminder settings for new subscriptions and documents.'
        )}
      </p>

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
