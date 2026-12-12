'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2, Send, CheckCircle2, Webhook } from 'lucide-react';
import { webhookConfigSchema, type WebhookConfigInput } from '@/lib/validation';
import { WebhookFormats, type WebhookFormat } from '@/config';
import { useLocale } from '@/providers/locale-provider';
import { Badge } from '@/components/ui/badge';
import { useSettings } from '@/hooks/use-settings';

export interface WebhookConfigFormProps {
  initialData: {
    enabled: boolean;
    url: string;
    hasSecret: boolean;
    events: string[];
    format?: WebhookFormat;
  };
  onSave: () => void;
}

const webhookEvents = [
  { id: 'reminder', label: 'Reminder' },
  { id: 'subscription', label: 'Subscription' },
  { id: 'document', label: 'Document' },
] as const;

export function WebhookConfigForm({ initialData, onSave }: WebhookConfigFormProps) {
  const { t } = useLocale();
  const { updateWebhookConfig, testWebhookConfig } = useSettings();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<WebhookConfigInput>({
    resolver: zodResolver(webhookConfigSchema),
    defaultValues: {
      enabled: initialData.enabled,
      url: initialData.url,
      secret: '',
      events: initialData.events as Array<'reminder' | 'subscription' | 'document'>,
      format: initialData.format ?? 'auto',
    },
  });

  const enabled = useWatch({ control, name: 'enabled' }) ?? false;
  const selectedEvents = useWatch({ control, name: 'events' }) ?? [];
  const selectedFormat = useWatch({ control, name: 'format' }) ?? 'auto';

  async function onSubmit(data: WebhookConfigInput) {
    setSaving(true);
    const success = await updateWebhookConfig(data as unknown as Record<string, unknown>);
    if (success) {
      toast.success(t('admin.webhook.saveSuccess', 'Webhook settings saved successfully'));
      onSave();
    } else {
      toast.error(t('admin.webhook.saveFailed', 'Failed to save webhook settings'));
    }
    setSaving(false);
  }

  async function sendTestWebhook() {
    setTesting(true);
    const result = await testWebhookConfig();
    if (result.success) {
      toast.success(
        t('admin.webhook.testSuccess', `Test webhook sent successfully (HTTP ${result.statusCode})`)
      );
    } else {
      toast.error(t('admin.webhook.testFailed', `Failed: ${result.error || 'Unknown error'}`));
    }
    setTesting(false);
  }

  function toggleEvent(eventId: string) {
    const currentEvents = selectedEvents || [];
    const typedEventId = eventId as WebhookConfigInput['events'][number];
    if (currentEvents.includes(typedEventId)) {
      setValue(
        'events',
        currentEvents.filter((e) => e !== typedEventId)
      );
    } else {
      setValue('events', [...currentEvents, typedEventId]);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Switch
            id="webhook-enabled"
            checked={enabled}
            onCheckedChange={(checked) => setValue('enabled', checked)}
          />
          <Label htmlFor="webhook-enabled">
            {t('admin.webhook.enableWebhook', 'Enable global webhook')}
          </Label>
        </div>
        {enabled && (
          <Badge variant="default">
            <Webhook className="h-3 w-3 mr-1" />
            {t('admin.webhook.active', 'Active')}
          </Badge>
        )}
      </div>

      <div className={!enabled ? 'opacity-50 pointer-events-none' : ''}>
        <div className="space-y-2">
          <Label htmlFor="webhook-url">{t('admin.webhook.url', 'Webhook URL')}</Label>
          <Input
            id="webhook-url"
            placeholder="https://hooks.example.com/..."
            {...register('url')}
            disabled={!enabled}
          />
          {errors.url && typeof errors.url.message === 'string' && (
            <p className="text-sm text-destructive">{errors.url.message}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {t('admin.webhook.urlHint', 'Use webhook.site or similar for testing')}
          </p>
        </div>

        <div className="space-y-2 mt-4">
          <Label htmlFor="webhook-secret">{t('admin.webhook.secret', 'Signing Secret')}</Label>
          <Input
            id="webhook-secret"
            type="password"
            placeholder={initialData.hasSecret ? '********' : ''}
            {...register('secret')}
            disabled={!enabled}
          />
          {initialData.hasSecret && (
            <p className="text-xs text-muted-foreground">
              {t('admin.webhook.secretHint', 'Leave empty to keep current secret')}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {t(
              'admin.webhook.secretDesc',
              'Used to sign payloads with HMAC-SHA256. Sent in X-Webhook-Signature header.'
            )}
          </p>
        </div>

        <div className="space-y-2 mt-4">
          <Label htmlFor="webhook-format">{t('admin.webhook.format', 'Format')}</Label>
          <Select
            value={selectedFormat}
            onValueChange={(value) => setValue('format', value as WebhookFormat)}
            disabled={!enabled}
          >
            <SelectTrigger id="webhook-format">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WebhookFormats.map((format) => (
                <SelectItem key={format} value={format}>
                  {t(`settings.personalWebhook.formats.${format}`, format)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {t(
              'admin.webhook.formatHint',
              'Body format sent to the global webhook. Auto detects Discord and Slack from the URL.'
            )}
          </p>
        </div>

        <div className="space-y-2 mt-4">
          <Label>{t('admin.webhook.events', 'Event Types')}</Label>
          <div className="flex flex-wrap gap-4">
            {webhookEvents.map((event) => (
              <div key={event.id} className="flex items-center space-x-2">
                <Checkbox
                  id={`event-${event.id}`}
                  checked={selectedEvents.includes(
                    event.id as WebhookConfigInput['events'][number]
                  )}
                  onCheckedChange={() => toggleEvent(event.id)}
                  disabled={!enabled}
                />
                <Label
                  htmlFor={`event-${event.id}`}
                  className="text-sm cursor-pointer"
                  onClick={(e) => {
                    e.preventDefault();
                    toggleEvent(event.id);
                  }}
                >
                  {t(
                    `admin.webhook.event${event.id.charAt(0).toUpperCase() + event.id.slice(1)}`,
                    event.label
                  )}
                </Label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-between pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={sendTestWebhook}
          disabled={!enabled || testing}
        >
          {testing ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Send className="mr-2 h-4 w-4" />
          )}
          {testing
            ? t('admin.webhook.testing', 'Testing...')
            : t('admin.webhook.sendTest', 'Send Test')}
        </Button>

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
  );
}
