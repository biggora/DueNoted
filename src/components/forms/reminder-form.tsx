'use client';

import { useForm, useWatch } from 'react-hook-form';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import {
  PRIORITY_OPTIONS,
  NOTIFICATION_METHOD_OPTIONS,
  ReminderPriorities,
  NotificationMethods,
} from '@/config';

interface ReminderFormProps {
  initialValues?: Record<string, any> | null; // eslint-disable-line @typescript-eslint/no-explicit-any
  onSubmit: (values: any) => Promise<void>; // eslint-disable-line @typescript-eslint/no-explicit-any
  onCancel?: () => void;
  isLoading?: boolean;
}

export function ReminderForm({ initialValues, onSubmit, onCancel, isLoading }: ReminderFormProps) {
  const { t } = useLocale();

  const formSchema = z
    .object({
      title: z.string().min(1, t('validation.titleRequired', 'Title is required')),
      description: z.string().optional(),
      dueDate: z.date(),
      priority: z.enum([
        ReminderPriorities.LOW,
        ReminderPriorities.MEDIUM,
        ReminderPriorities.HIGH,
      ]),
      notifyVia: z.enum([
        NotificationMethods.APP,
        NotificationMethods.EMAIL,
        NotificationMethods.WEBHOOK,
      ]),
      webhookUrl: z
        .string()
        .url(t('validation.urlInvalid', 'Invalid URL'))
        .optional()
        .or(z.literal('')),
    })
    .refine(
      (data) => {
        if (data.notifyVia === 'webhook' && !data.webhookUrl) {
          return false;
        }
        return true;
      },
      {
        message: t('validation.webhookUrlRequired', 'Webhook URL is required'),
        path: ['webhookUrl'],
      }
    );

  type ReminderFormValues = z.infer<typeof formSchema>;

  const form = useForm<ReminderFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialValues?.title || '',
      description: initialValues?.description || '',
      dueDate: initialValues?.dueDate ? new Date(initialValues.dueDate) : new Date(),
      priority: initialValues?.priority || 'medium',
      notifyVia: initialValues?.notifyVia || 'app',
      webhookUrl: initialValues?.webhookUrl || '',
    },
  });

  const notifyVia = useWatch({ control: form.control, name: 'notifyVia' });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('reminders.titleField', 'Reminder Title')}</FormLabel>
              <FormControl>
                <Input
                  placeholder={t('reminders.titlePlaceholder', 'e.g. Pay utility bills')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('reminders.description', 'Description')} ({t('common.optional', 'Optional')})
              </FormLabel>
              <FormControl>
                <Input
                  placeholder={t('common.descriptionPlaceholder', 'Additional details...')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="dueDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>{t('reminders.dueDate', 'Due Date')}</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={'outline'}
                        className={cn(
                          'w-full pl-3 text-left font-normal',
                          !field.value && 'text-muted-foreground'
                        )}
                      >
                        {field.value ? (
                          format(field.value, 'PPP')
                        ) : (
                          <span>{t('reminders.pickDate', 'Pick a date')}</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) => date < new Date('1900-01-01')}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="priority"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('reminders.priority', 'Priority')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('reminders.selectPriority', 'Select priority')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {PRIORITY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {t(option.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="notifyVia"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('reminders.notifyVia', 'Notify Via')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('reminders.selectMethod', 'Select method')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {NOTIFICATION_METHOD_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {t(option.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {notifyVia === 'webhook' && (
            <FormField
              control={form.control}
              name="webhookUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('reminders.webhookUrl', 'Webhook URL')}</FormLabel>
                  <FormControl>
                    <Input placeholder="https://discord.com/api/webhooks/..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              {t('actions.cancel', 'Cancel')}
            </Button>
          )}
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {initialValues?.id ? t('actions.update', 'Update') : t('actions.add', 'Add')}{' '}
            {t('common.reminders', 'Reminder')}
          </Button>
        </div>
      </form>
    </Form>
  );
}
