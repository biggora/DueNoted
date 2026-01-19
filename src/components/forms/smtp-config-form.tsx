'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Loader2, Send, CheckCircle2, XCircle, Database, Server } from 'lucide-react';
import { smtpConfigSchema, type SmtpConfigInput } from '@/lib/validation';
import { useLocale } from '@/providers/locale-provider';
import { Badge } from '@/components/ui/badge';

interface SmtpConfigFormProps {
  initialData: {
    enabled: boolean;
    host: string;
    port: number;
    user: string;
    from: string;
    secure: boolean;
    source: 'database' | 'environment' | 'none';
    hasPassword: boolean;
  };
  onSave: () => void;
}

export function SmtpConfigForm({ initialData, onSave }: SmtpConfigFormProps) {
  const { t } = useLocale();
  const [saving, setSaving] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [sending, setSending] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SmtpConfigInput>({
    resolver: zodResolver(smtpConfigSchema),
    defaultValues: {
      enabled: initialData.enabled,
      host: initialData.host,
      port: initialData.port,
      user: initialData.user,
      from: initialData.from,
      secure: initialData.secure,
      pass: '',
    },
  });

  const enabled = watch('enabled');
  const secure = watch('secure');

  async function onSubmit(data: SmtpConfigInput) {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smtp: data }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(
          result.message || t('admin.smtp.saveFailed', 'Failed to save SMTP settings')
        );
      }

      toast.success(t('admin.smtp.saveSuccess', 'SMTP settings saved successfully'));
      onSave();
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(t('admin.smtp.saveFailed', 'Failed to save SMTP settings'));
      }
    } finally {
      setSaving(false);
    }
  }

  async function sendTestEmail() {
    if (!testEmail) {
      toast.error(t('settings.toasts.emailRequired', 'Please enter an email address'));
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/admin/smtp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || t('settings.toasts.failedSendEmail', 'Failed to send test email')
        );
      }

      toast.success(t('settings.toasts.emailSent', 'Test email sent successfully'));
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(t('settings.toasts.failedSendEmail', 'Failed to send test email'));
      }
    } finally {
      setSending(false);
    }
  }

  const sourceLabel =
    initialData.source === 'database'
      ? t('admin.smtp.sourceDatabase', 'Database')
      : initialData.source === 'environment'
        ? t('admin.smtp.sourceEnv', 'Environment')
        : t('admin.smtp.sourceNone', 'Not Configured');

  const sourceIcon =
    initialData.source === 'database' ? (
      <Database className="h-3 w-3 mr-1" />
    ) : initialData.source === 'environment' ? (
      <Server className="h-3 w-3 mr-1" />
    ) : (
      <XCircle className="h-3 w-3 mr-1" />
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Switch
            id="smtp-enabled"
            checked={enabled}
            onCheckedChange={(checked) => setValue('enabled', checked)}
          />
          <Label htmlFor="smtp-enabled">
            {t('admin.smtp.enableDb', 'Enable database SMTP configuration')}
          </Label>
        </div>
        <Badge variant={initialData.source !== 'none' ? 'default' : 'secondary'}>
          {sourceIcon}
          {sourceLabel}
        </Badge>
      </div>

      {!enabled && initialData.source === 'environment' && (
        <p className="text-sm text-muted-foreground">
          {t('admin.smtp.envFallback', 'Using environment variables for SMTP configuration.')}
        </p>
      )}

      <div className={!enabled ? 'opacity-50 pointer-events-none' : ''}>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="smtp-host">{t('admin.smtp.host', 'SMTP Host')}</Label>
            <Input
              id="smtp-host"
              placeholder="smtp.example.com"
              {...register('host')}
              disabled={!enabled}
            />
            {errors.host && typeof errors.host.message === 'string' && (
              <p className="text-sm text-destructive">{errors.host.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtp-port">{t('admin.smtp.port', 'Port')}</Label>
            <Input
              id="smtp-port"
              type="number"
              placeholder="587"
              {...register('port', { valueAsNumber: true })}
              disabled={!enabled}
            />
            {errors.port && typeof errors.port.message === 'string' && (
              <p className="text-sm text-destructive">{errors.port.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="smtp-user">{t('admin.smtp.user', 'Username')}</Label>
            <Input
              id="smtp-user"
              placeholder="user@example.com"
              {...register('user')}
              disabled={!enabled}
            />
            {errors.user && typeof errors.user.message === 'string' && (
              <p className="text-sm text-destructive">{errors.user.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtp-pass">{t('admin.smtp.password', 'Password')}</Label>
            <Input
              id="smtp-pass"
              type="password"
              placeholder={initialData.hasPassword ? '********' : ''}
              {...register('pass')}
              disabled={!enabled}
            />
            {initialData.hasPassword && (
              <p className="text-xs text-muted-foreground">
                {t('admin.smtp.passwordHint', 'Leave empty to keep current password')}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="smtp-from">{t('admin.smtp.from', 'From Address')}</Label>
            <Input
              id="smtp-from"
              type="email"
              placeholder="noreply@example.com"
              {...register('from')}
              disabled={!enabled}
            />
            {errors.from && typeof errors.from.message === 'string' && (
              <p className="text-sm text-destructive">{errors.from.message}</p>
            )}
          </div>

          <div className="space-y-2 flex items-center pt-8">
            <Switch
              id="smtp-secure"
              checked={secure}
              onCheckedChange={(checked) => setValue('secure', checked)}
              disabled={!enabled}
            />
            <Label htmlFor="smtp-secure" className="ml-2">
              {t('admin.smtp.secure', 'Use TLS/SSL')}
            </Label>
          </div>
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

      {(initialData.source !== 'none' || enabled) && (
        <div className="border-t pt-4 mt-4">
          <Label htmlFor="testEmail">{t('admin.sendTest', 'Send Test Email')}</Label>
          <div className="flex gap-2 mt-2">
            <Input
              id="testEmail"
              type="email"
              placeholder="test@example.com"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
            />
            <Button type="button" onClick={sendTestEmail} disabled={sending}>
              {sending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {sending ? t('actions.sending', 'Sending...') : t('actions.send', 'Send')}
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
