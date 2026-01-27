'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Loader2, Send, CheckCircle2, MessageSquare } from 'lucide-react';
import { appriseConfigSchema, type AppriseConfigInput } from '@/lib/validation';
import { useLocale } from '@/providers/locale-provider';
import { Badge } from '@/components/ui/badge';
import { useSettings } from '@/hooks/use-settings';

export interface AppriseConfigFormProps {
  initialData: {
    enabled: boolean;
    url: string;
    urls: string;
  };
  onSave: () => void;
}

export function AppriseConfigForm({ initialData, onSave }: AppriseConfigFormProps) {
  const { t } = useLocale();
  const { updateAppriseConfig, testAppriseConfig } = useSettings();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<AppriseConfigInput>({
    resolver: zodResolver(appriseConfigSchema),
    defaultValues: {
      enabled: initialData.enabled,
      url: initialData.url,
      urls: initialData.urls,
    },
  });

  const enabled = useWatch({ control, name: 'enabled' }) ?? false;

  async function onSubmit(data: AppriseConfigInput) {
    setSaving(true);
    const success = await updateAppriseConfig(data as unknown as Record<string, unknown>);
    if (success) {
      toast.success(t('admin.apprise.saveSuccess', 'Apprise settings saved successfully'));
      onSave();
    } else {
      toast.error(t('admin.apprise.saveFailed', 'Failed to save Apprise settings'));
    }
    setSaving(false);
  }

  async function sendTestNotification() {
    setTesting(true);
    const result = await testAppriseConfig();
    if (result.success) {
      toast.success(
        t(
          'admin.apprise.testSuccess',
          `Test notification sent successfully (HTTP ${result.statusCode})`
        )
      );
    } else {
      toast.error(t('admin.apprise.testFailed', `Failed: ${result.error || 'Unknown error'}`));
    }
    setTesting(false);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Switch
            id="apprise-enabled"
            checked={enabled}
            onCheckedChange={(checked) => setValue('enabled', checked)}
          />
          <Label htmlFor="apprise-enabled">
            {t('admin.apprise.enableApprise', 'Enable Apprise Notifications')}
          </Label>
        </div>
        {enabled && (
          <Badge variant="default">
            <MessageSquare className="h-3 w-3 mr-1" />
            {t('admin.apprise.active', 'Active')}
          </Badge>
        )}
      </div>

      <div className={!enabled ? 'opacity-50 pointer-events-none' : ''}>
        <div className="space-y-2">
          <Label htmlFor="apprise-url">{t('admin.apprise.apiUrl', 'Apprise API URL')}</Label>
          <Input
            id="apprise-url"
            placeholder="http://localhost:8000/notify"
            {...register('url')}
            disabled={!enabled}
          />
          {errors.url && typeof errors.url.message === 'string' && (
            <p className="text-sm text-destructive">{errors.url.message}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {t('admin.apprise.urlHint', 'The notify endpoint of your Apprise API instance')}
          </p>
        </div>

        <div className="space-y-2 mt-4">
          <Label htmlFor="apprise-urls">
            {t('admin.apprise.serviceUrls', 'Apprise Service URLs')}
          </Label>
          <Input
            id="apprise-urls"
            placeholder="mailto://user:pass@gmail.com, discord://webhook_id/token"
            {...register('urls')}
            disabled={!enabled}
          />
          {errors.urls && typeof errors.urls.message === 'string' && (
            <p className="text-sm text-destructive">{errors.urls.message}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {t('admin.apprise.urlsHint', 'Comma-separated list of Apprise service URLs')}
          </p>
        </div>
      </div>

      <div className="flex justify-between pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={sendTestNotification}
          disabled={!enabled || testing}
        >
          {testing ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Send className="mr-2 h-4 w-4" />
          )}
          {testing
            ? t('admin.apprise.testing', 'Testing...')
            : t('admin.apprise.sendTest', 'Send Test')}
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
