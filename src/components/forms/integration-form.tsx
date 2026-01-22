'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { toast } from 'sonner';
import { useLocale } from '@/providers/locale-provider';

const integrationSchema = z.object({
  enabled: z.boolean(),
  clientId: z.string().optional(),
  clientSecret: z.string().optional(),
});

type IntegrationFormValues = z.infer<typeof integrationSchema>;

interface IntegrationFormProps {
  provider: 'google' | 'github';
  initialData: {
    enabled: boolean;
    clientId: string;
    clientSecret: string;
  };
  onSave?: () => void;
}

export function IntegrationForm({ provider, initialData, onSave }: IntegrationFormProps) {
  const { t } = useLocale();
  const [saving, setSaving] = useState(false);

  const form = useForm<IntegrationFormValues>({
    resolver: zodResolver(integrationSchema),
    defaultValues: {
      enabled: initialData.enabled,
      clientId: initialData.clientId,
      clientSecret: initialData.clientSecret,
    },
  });

  async function onSubmit(data: IntegrationFormValues) {
    if (data.enabled && (!data.clientId || !data.clientSecret)) {
      toast.error(t('errors.missingCredentials', 'Client ID and Secret are required when enabled'));
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/integrations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          config: data,
        }),
      });

      if (!res.ok) throw new Error('Failed to update settings');

      toast.success(t('settings.saved', 'Settings saved successfully'));
      onSave?.();
    } catch {
      toast.error(t('errors.saveFailed', 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
  }

  const providerName = provider === 'google' ? 'Google' : 'GitHub';

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-lg">
        <FormField
          control={form.control}
          name="enabled"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">
                  {t('settings.enableIntegration', `Enable ${providerName} Login`)}
                </FormLabel>
                <FormDescription>
                  {t(
                    'settings.integrationDesc',
                    `Allow users to sign in with their ${providerName} account`
                  )}
                </FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <FormField
            control={form.control}
            name="clientId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Client ID</FormLabel>
                <FormControl>
                  <Input {...field} type="text" placeholder={`${providerName} Client ID`} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="clientSecret"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Client Secret</FormLabel>
                <FormControl>
                  <Input {...field} type="password" placeholder={`${providerName} Client Secret`} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Save className="mr-2 h-4 w-4" />
          {t('actions.save', 'Save Changes')}
        </Button>
      </form>
    </Form>
  );
}
