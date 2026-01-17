'use client';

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
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { Currencies } from '@/config/currency';
import { DEFAULT_CURRENCY } from '@/lib/constants';

export interface UserFormValues {
  email: string;
  password?: string;
  name: string;
  role: 'user' | 'admin';
  locale: 'ru' | 'en';
  theme: 'light' | 'dark' | 'system';
  currency: string;
}

interface UserFormProps {
  initialValues?: Partial<UserFormValues>;
  onSubmit: (values: UserFormValues) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  isEdit?: boolean;
}

export function UserForm({ initialValues, onSubmit, onCancel, isLoading, isEdit }: UserFormProps) {
  const { t } = useLocale();

  const currencies = [
    { value: Currencies.RUB, label: t('currencies.RUB') },
    { value: 'USD', label: t('currencies.USD') },
    { value: 'EUR', label: t('currencies.EUR') },
    { value: 'GBP', label: t('currencies.GBP') },
    { value: 'TRY', label: t('currencies.TRY') },
    { value: 'KZT', label: t('currencies.KZT') },
    { value: 'GEL', label: t('currencies.GEL') },
  ];

  const formSchema = z.object({
    email: z.string().email(t('validation.emailInvalid', 'Invalid email address')),
    password: z
      .string()
      .min(8, t('validation.passwordMin', 'Password must be at least 8 characters'))
      .optional()
      .or(z.literal('')),
    name: z.string().min(2, t('validation.nameMin', 'Name must be at least 2 characters')),
    role: z.enum(['user', 'admin']),
    locale: z.enum(['ru', 'en']),
    theme: z.enum(['light', 'dark', 'system']),
    currency: z.string().min(1, t('validation.currencyRequired', 'Currency is required')),
  });

  const form = useForm<UserFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: initialValues?.email || '',
      password: '',
      name: initialValues?.name || '',
      role: initialValues?.role || 'user',
      locale: initialValues?.locale || 'ru',
      theme: initialValues?.theme || 'system',
      currency: initialValues?.currency || DEFAULT_CURRENCY,
    },
  });

  const handleFormSubmit = async (values: UserFormValues) => {
    // Remove empty password on edit
    const payload = { ...values };
    if (isEdit && !values.password) {
      delete payload.password;
    }
    await onSubmit(payload);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.email', 'Email')}</FormLabel>
              <FormControl>
                <Input type="email" placeholder={t('admin.emailPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('auth.name', 'Name')}</FormLabel>
              <FormControl>
                <Input placeholder={t('admin.namePlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('auth.password', 'Password')}
                {isEdit ? ` (${t('admin.leavePasswordEmpty')})` : ''}
              </FormLabel>
              <FormControl>
                <Input type="password" placeholder={'••••••••'} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.role', 'Role')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('admin.selectRole', 'Select role')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="user">{t('admin.user', 'User')}</SelectItem>
                    <SelectItem value="admin">{t('admin.adminRole', 'Administrator')}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('settings.currency', 'Currency')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('admin.selectCurrency', 'Select currency')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {currencies.map((currency) => (
                      <SelectItem key={currency.value} value={currency.value}>
                        {currency.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="locale"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('settings.language', 'Language')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('admin.selectLocale', 'Select locale')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="ru">Русский</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="theme"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('settings.theme', 'Theme')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('admin.selectTheme', 'Select theme')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="light">{t('settings.light', 'Light')}</SelectItem>
                    <SelectItem value="dark">{t('settings.dark', 'Dark')}</SelectItem>
                    <SelectItem value="system">{t('settings.system', 'System')}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              {t('actions.cancel', 'Cancel')}
            </Button>
          )}
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEdit ? t('admin.editUser', 'Edit User') : t('admin.addUser', 'Add User')}
          </Button>
        </div>
      </form>
    </Form>
  );
}
