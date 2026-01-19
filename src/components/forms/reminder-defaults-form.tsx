'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Bell } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import {
  SUBSCRIPTION_REMINDER_DAYS_OPTIONS,
  SUBSCRIPTION_REMINDER_REPEAT_OPTIONS,
  DOCUMENT_REMINDER_LEAD_TIME_OPTIONS,
  DOCUMENT_REMINDER_REPEAT_OPTIONS,
} from '@/config';
import type { ReminderDefaults } from '@/lib/settings';

const formSchema = z.object({
  subscription: z.object({
    daysBefore: z.number().int().min(1).max(10),
    repeat: z.string(),
  }),
  document: z.object({
    leadTime: z.string(),
    repeat: z.string(),
  }),
});

export type ReminderDefaultsFormValues = z.infer<typeof formSchema>;

interface ReminderDefaultsFormProps {
  initialData: ReminderDefaults;
  onSave: () => void;
}

export function ReminderDefaultsForm({ initialData, onSave }: ReminderDefaultsFormProps) {
  const { t } = useLocale();
  const [saving, setSaving] = useState(false);

  const form = useForm<ReminderDefaultsFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      subscription: {
        daysBefore: initialData.subscription.daysBefore,
        repeat: initialData.subscription.repeat,
      },
      document: {
        leadTime: initialData.document.leadTime,
        repeat: initialData.document.repeat,
      },
    },
  });

  async function onSubmit(data: ReminderDefaultsFormValues) {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reminderDefaults: data }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(
          result.message ||
            t('admin.reminderDefaults.saveFailed', 'Failed to save reminder defaults')
        );
      }

      toast.success(
        t('admin.reminderDefaults.saveSuccess', 'Default reminder settings saved successfully')
      );
      onSave();
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(t('admin.reminderDefaults.saveFailed', 'Failed to save reminder defaults'));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Subscription Defaults */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-medium">{t('subscriptions.title', 'Subscriptions')}</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              'admin.reminderDefaults.subscriptionDesc',
              'Default reminder settings for new subscriptions. These can be overridden when creating or editing a subscription.'
            )}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6">
            <FormField
              control={form.control}
              name="subscription.daysBefore"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('reminders.daysBeforeLabel', 'Days Before')}</FormLabel>
                  <Select
                    onValueChange={(val) => field.onChange(parseInt(val, 10))}
                    value={field.value?.toString()}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={t('reminders.selectLeadTime', 'Select lead time')}
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SUBSCRIPTION_REMINDER_DAYS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value.toString()}>
                          {opt.value}{' '}
                          {opt.value === 1 ? t('settings.day', 'day') : t('settings.days', 'days')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="subscription.repeat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('reminders.repeat.label', 'Repeat')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('reminders.selectRepeat', 'Select repeat')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SUBSCRIPTION_REMINDER_REPEAT_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {t(opt.labelKey)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Document Defaults */}
        <div className="space-y-4 border-t pt-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-medium">{t('documents.title', 'Documents')}</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              'admin.reminderDefaults.documentDesc',
              'Default reminder settings for new documents. These can be overridden when creating or editing a document.'
            )}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6">
            <FormField
              control={form.control}
              name="document.leadTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('reminders.leadTime.label', 'Lead Time')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={t('reminders.selectLeadTime', 'Select lead time')}
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DOCUMENT_REMINDER_LEAD_TIME_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {t(opt.labelKey)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="document.repeat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('reminders.repeat.label', 'Repeat')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('reminders.selectRepeat', 'Select repeat')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DOCUMENT_REMINDER_REPEAT_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {t(opt.labelKey)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('actions.saving', 'Saving...')}
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {t('actions.save', 'Save')}
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
