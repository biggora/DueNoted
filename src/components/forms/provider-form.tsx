'use client';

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
import { useLocale } from '@/providers/locale-provider';

const providerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  clientId: z.string().min(1, 'Client ID is required'),
  clientSecret: z.string().min(1, 'Client Secret is required'),
  authorizationUrl: z.string().optional(),
  tokenUrl: z.string().optional(),
  userInfoUrl: z.string().optional(),
  scopes: z.string().optional(),
  enabled: z.boolean(),
});

export type ProviderFormValues = z.infer<typeof providerSchema>;

interface AuthProvider {
  id: string;
  name: string;
  slug: string;
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  authorizationUrl?: string;
  tokenUrl?: string;
  userInfoUrl?: string;
  scopes: string;
}

interface ProviderFormProps {
  initialValues?: AuthProvider | null;
  onSubmit: (data: ProviderFormValues) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function ProviderForm({ initialValues, onSubmit, onCancel, isLoading }: ProviderFormProps) {
  const { t } = useLocale();

  const form = useForm<ProviderFormValues>({
    resolver: zodResolver(providerSchema),
    defaultValues: {
      name: initialValues?.name || '',
      slug: initialValues?.slug || '',
      clientId: initialValues?.clientId || '',
      clientSecret: initialValues?.clientSecret || '',
      authorizationUrl: initialValues?.authorizationUrl || '',
      tokenUrl: initialValues?.tokenUrl || '',
      userInfoUrl: initialValues?.userInfoUrl || '',
      scopes: initialValues?.scopes || 'openid profile email',
      enabled: initialValues?.enabled ?? true,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.integrations.form.name', 'Name')}</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Google" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.integrations.form.slug', 'Slug')}</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. google" {...field} />
                </FormControl>
                <FormDescription className="text-xs">
                  {t('admin.integrations.form.slugDesc', 'Used in URLs: /api/auth/[slug]')}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="space-y-4">
          <FormField
            control={form.control}
            name="clientId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.integrations.form.clientId', 'Client ID')}</FormLabel>
                <FormControl>
                  <Input {...field} type="text" />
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
                <FormLabel>{t('admin.integrations.form.clientSecret', 'Client Secret')}</FormLabel>
                <FormControl>
                  <Input {...field} type="password" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="space-y-4 border-t pt-4">
          <h4 className="font-medium text-sm text-muted-foreground">
            {t(
              'admin.integrations.form.advanced',
              'Advanced Configuration (Optional for standard providers)'
            )}
          </h4>
          <FormField
            control={form.control}
            name="authorizationUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">
                  {t('admin.integrations.form.authUrl', 'Authorization URL')}
                </FormLabel>
                <FormControl>
                  <Input {...field} placeholder="https://..." className="h-8 text-sm" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="tokenUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">
                  {t('admin.integrations.form.tokenUrl', 'Token URL')}
                </FormLabel>
                <FormControl>
                  <Input {...field} placeholder="https://..." className="h-8 text-sm" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="userInfoUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">
                  {t('admin.integrations.form.userInfoUrl', 'User Info URL')}
                </FormLabel>
                <FormControl>
                  <Input {...field} placeholder="https://..." className="h-8 text-sm" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="scopes"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">
                  {t('admin.integrations.form.scopes', 'Scopes')}
                </FormLabel>
                <FormControl>
                  <Input {...field} placeholder="openid profile email" className="h-8 text-sm" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="enabled"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 bg-muted/20">
              <div className="space-y-0.5">
                <FormLabel className="text-sm font-medium">
                  {t('admin.integrations.form.enable', 'Enable Provider')}
                </FormLabel>
                <FormDescription className="text-xs">
                  {t(
                    'admin.integrations.form.enableDesc',
                    'Users will be able to login with this provider'
                  )}
                </FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-2 pt-4">
          <Button variant="outline" type="button" onClick={onCancel} disabled={isLoading}>
            {t('actions.cancel', 'Cancel')}
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Save className="mr-2 h-4 w-4" />
            {t('actions.save', 'Save Changes')}
          </Button>
        </div>
      </form>
    </Form>
  );
}
