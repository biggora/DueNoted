'use client';

import { useState, useEffect } from 'react';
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
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCategories } from '@/hooks/use-categories';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { ru, enUS } from 'date-fns/locale';
import { CalendarIcon, Loader2, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import {
  CURRENCY_OPTIONS,
  BILLING_CYCLE_OPTIONS,
  BillingCycles,
  SUBSCRIPTION_REMINDER_DAYS_OPTIONS,
  SUBSCRIPTION_REMINDER_REPEAT_OPTIONS,
  SubscriptionReminderRepeats,
} from '@/config';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import type { Subscription } from '@/hooks/use-subscriptions';

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useSettings } from '@/hooks/use-settings';
import { useAuth } from '@/hooks/use-auth';

const formSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  amount: z
    .string()
    .min(1, 'Amount is required')
    .regex(/^\d+([.,]\d{1,2})?$/, 'Enter a valid amount (e.g. 9.99)'),
  currency: z.string().min(1, 'Currency is required'),
  billingCycle: z.enum([
    BillingCycles.DAILY,
    BillingCycles.WEEKLY,
    BillingCycles.MONTHLY,
    BillingCycles.QUARTERLY,
    BillingCycles.SEMIANNUAL,
    BillingCycles.YEARLY,
  ]),
  startDate: z.date(),
  isActive: z.boolean(),
  url: z.string().url('Invalid URL').optional().or(z.literal('')),
  notes: z.string().optional(),
  reminderLeadTime: z.coerce.number().int().min(1).max(10).optional().nullable(),
  reminderRepeat: z.string().optional().nullable(),
});

export type SubscriptionFormValues = z.infer<typeof formSchema>;

/** Metadata about which fields the user actually changed. */
export interface SubscriptionFormMeta {
  /** True when the user changed the "Next Payment" date field. */
  dateChanged: boolean;
}

interface SubscriptionFormProps {
  initialValues?: Partial<Subscription> | null;
  onSubmit: (values: SubscriptionFormValues, meta: SubscriptionFormMeta) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
}

export function SubscriptionForm({
  initialValues,
  onSubmit,
  onCancel,
  isLoading,
}: SubscriptionFormProps) {
  const { categories } = useCategories();
  const { t, locale } = useLocale();
  const dateFnsLocale = locale === 'ru' ? ru : enUS;
  const { user } = useAuth();
  const { reminderDefaults, fetchReminderDefaults } = useSettings();
  const [isReminderOpen, setIsReminderOpen] = useState(false);

  // Fetch reminder defaults for new subscriptions
  useEffect(() => {
    if (!initialValues?.id && !reminderDefaults) {
      fetchReminderDefaults();
    }
  }, [initialValues?.id, reminderDefaults, fetchReminderDefaults]);

  const form = useForm<SubscriptionFormValues>({
    resolver: zodResolver(formSchema) as never,
    defaultValues: {
      name: initialValues?.name || '',
      description: initialValues?.description || '',
      categoryId: initialValues?.category?.id || initialValues?.categoryId || null,
      amount: initialValues?.amount?.toString() || '',
      currency: initialValues?.currency || user?.currency || DEFAULT_CURRENCY,
      billingCycle: initialValues?.billingCycle || BillingCycles.MONTHLY,
      // In EDIT mode the "Next Payment" field reflects the (possibly advanced)
      // nextBillingDate; in CREATE mode it falls back to startDate / today.
      startDate: initialValues?.id
        ? initialValues?.nextBillingDate
          ? new Date(initialValues.nextBillingDate)
          : initialValues?.startDate
            ? new Date(initialValues.startDate)
            : new Date()
        : initialValues?.startDate
          ? new Date(initialValues.startDate)
          : new Date(),
      isActive: initialValues?.isActive ?? true,
      url: initialValues?.url || '',
      notes: initialValues?.notes || '',
      // Use reminder defaults for new subscriptions, otherwise use existing values
      reminderLeadTime:
        initialValues?.reminderLeadTime ?? reminderDefaults?.subscription?.leadTime ?? null,
      reminderRepeat:
        initialValues?.reminderRepeat ??
        reminderDefaults?.subscription?.repeat ??
        SubscriptionReminderRepeats.NONE,
    },
  });

  // Reset form when initialValues changes (e.g. switching between different subscriptions to edit)
  useEffect(() => {
    if (initialValues) {
      form.reset({
        name: initialValues.name || '',
        description: initialValues.description || '',
        categoryId: initialValues.category?.id || initialValues.categoryId || null,
        amount: initialValues.amount?.toString() || '',
        currency: initialValues.currency || user?.currency || DEFAULT_CURRENCY,
        billingCycle: initialValues.billingCycle || BillingCycles.MONTHLY,
        // In EDIT mode the "Next Payment" field reflects the (possibly advanced)
        // nextBillingDate; in CREATE mode it falls back to startDate / today.
        startDate: initialValues.id
          ? initialValues.nextBillingDate
            ? new Date(initialValues.nextBillingDate)
            : initialValues.startDate
              ? new Date(initialValues.startDate)
              : new Date()
          : initialValues.startDate
            ? new Date(initialValues.startDate)
            : new Date(),
        isActive: initialValues.isActive ?? true,
        url: initialValues.url || '',
        notes: initialValues.notes || '',
        reminderLeadTime: initialValues.reminderLeadTime ?? null,
        reminderRepeat: initialValues.reminderRepeat ?? SubscriptionReminderRepeats.NONE,
      });
    } else {
      // For new subscriptions, using defaults
      form.reset({
        name: '',
        description: '',
        categoryId: null,
        amount: '',
        currency: user?.currency || DEFAULT_CURRENCY,
        billingCycle: BillingCycles.MONTHLY,
        startDate: new Date(),
        isActive: true,
        url: '',
        notes: '',
        reminderLeadTime: reminderDefaults?.subscription?.leadTime ?? null,
        reminderRepeat: reminderDefaults?.subscription?.repeat ?? SubscriptionReminderRepeats.NONE,
      });
    }
  }, [initialValues, reminderDefaults, form, user?.currency]);

  const handleFormSubmit = async (values: SubscriptionFormValues) => {
    await onSubmit(values, { dateChanged: Boolean(form.formState.dirtyFields.startDate) });
  };

  const handleAmountChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    onChange: (value: string) => void
  ) => {
    const value = e.target.value.replace(/,/g, '.');
    onChange(value);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('subscriptions.name')}</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Netflix" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('subscriptions.category')}</FormLabel>
                <Select
                  onValueChange={(val) => field.onChange(val === 'none' ? null : val)}
                  value={field.value || 'none'}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('subscriptions.category')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">{t('subscriptions.none')}</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        <span className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.icon}{' '}
                          {cat.isSystem
                            ? t(`categories.names.${cat.name.toLowerCase()}`)
                            : cat.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('subscriptions.amount')}</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    {...field}
                    onChange={(e) => handleAmountChange(e, field.onChange)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('subscriptions.currency')}</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('subscriptions.currency')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CURRENCY_OPTIONS.map((curr) => (
                      <SelectItem key={curr.value} value={curr.value}>
                        {t(curr.labelKey)}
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
            name="billingCycle"
            render={({ field }) => (
              <FormItem className="col-span-2 md:col-span-1">
                <FormLabel>{t('subscriptions.period')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('subscriptions.period')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {BILLING_CYCLE_OPTIONS.map((cycle) => (
                      <SelectItem key={cycle.value} value={cycle.value}>
                        {t(cycle.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="startDate"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>{t('subscriptions.nextPayment')}</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={'outline'}
                      className={cn(
                        'w-full pl-3 text-left font-normal justify-between h-9 border-input bg-background px-3 py-2 text-sm ring-offset-background hover:bg-background',
                        !field.value && 'text-muted-foreground'
                      )}
                    >
                      {field.value ? (
                        format(field.value, 'PPP', { locale: dateFnsLocale })
                      ) : (
                        <span>{t('subscriptions.pickDate')}</span>
                      )}
                      <CalendarIcon className="h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    disabled={(date) => date < new Date('1900-01-01')}
                    startMonth={new Date('1900-01-01')}
                    endMonth={new Date(new Date().getFullYear() + 50, 11)}
                    captionLayout="dropdown"
                    defaultMonth={field.value || new Date()}
                    autoFocus
                  />
                </PopoverContent>
              </Popover>
              <FormDescription>{t('subscriptions.nextPaymentDesc')}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('subscriptions.url')} {t('actions.optional')}
              </FormLabel>
              <FormControl>
                <Input placeholder="https://..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Reminder Settings */}
        <div className="border-t pt-4 mt-4">
          <Collapsible open={isReminderOpen} onOpenChange={setIsReminderOpen}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium">{t('reminders.reminderSettings')}</h3>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-9 p-0">
                  <ChevronsUpDown className="h-4 w-4" />
                  <span className="sr-only">Toggle</span>
                </Button>
              </CollapsibleTrigger>
            </div>
            <CollapsibleContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="reminderLeadTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('reminders.daysBeforeLabel')}</FormLabel>
                      <Select
                        onValueChange={(val) =>
                          field.onChange(val === 'none' ? null : parseInt(val, 10))
                        }
                        value={field.value?.toString() || 'none'}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('reminders.selectLeadTime')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">{t('reminders.leadTime.none')}</SelectItem>
                          {SUBSCRIPTION_REMINDER_DAYS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value.toString()}>
                              {opt.value} {opt.value === 1 ? t('settings.day') : t('settings.days')}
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
                  name="reminderRepeat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('reminders.repeat.label')}</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || SubscriptionReminderRepeats.NONE}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('reminders.selectRepeat')} />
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
            </CollapsibleContent>
          </Collapsible>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              {t('actions.cancel')}
            </Button>
          )}
          <Button type="submit" disabled={isLoading || form.formState.isSubmitting}>
            {(isLoading || form.formState.isSubmitting) && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {initialValues?.id ? t('actions.save') : t('actions.add')}
          </Button>
        </div>
      </form>
    </Form>
  );
}
