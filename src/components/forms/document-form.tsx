'use client';

import { useState, useEffect } from 'react';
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
import { Switch } from '@/components/ui/switch';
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
import { CalendarIcon, Loader2, ChevronsUpDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import {
  DOCUMENT_TYPE_OPTIONS,
  DocumentTypes,
  DOCUMENT_REMINDER_LEAD_TIME_OPTIONS,
  DOCUMENT_REMINDER_REPEAT_OPTIONS,
  DocumentReminderRepeats,
} from '@/config';
import { useLocale } from '@/providers/locale-provider';
import type { Document } from '@/hooks/use-documents';
import type { ReminderDefaults } from '@/lib/settings';
import { clientLogger } from '@/lib/client-logger';

// Define type based on a static schema for export
const _staticSchema = z.object({
  name: z.string(),
  type: z.string(),
  customType: z.string().optional(),
  documentNumber: z.string().optional(),
  issueDate: z.date().optional(),
  expiryDate: z.date(),
  issuingAuthority: z.string().optional(),
  url: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean(),
  reminderLeadTime: z.string().optional().nullable(),
  reminderRepeat: z.string().optional().nullable(),
});

export type DocumentFormValues = z.infer<typeof _staticSchema>;

interface DocumentFormProps {
  initialValues?: Partial<Document> | null;
  onSubmit: (values: DocumentFormValues) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
}

export function DocumentForm({ initialValues, onSubmit, onCancel, isLoading }: DocumentFormProps) {
  const { t } = useLocale();
  const [reminderDefaults, setReminderDefaults] = useState<ReminderDefaults['document'] | null>(
    null
  );

  // Fetch reminder defaults for new documents
  // User settings take priority over admin defaults
  useEffect(() => {
    if (!initialValues?.id) {
      Promise.all([
        fetch('/api/auth/me').then((res) => res.json()),
        fetch('/api/admin/settings').then((res) => res.json()),
      ])
        .then(([userData, adminData]) => {
          // Prioritize user settings over admin defaults
          const userDefaults = userData.success ? userData.data?.defaultDocumentReminder : null;
          const adminDefaults = adminData.success
            ? adminData.data?.reminderDefaults?.document
            : null;
          setReminderDefaults(
            userDefaults || adminDefaults || { leadTime: '3m', repeat: 'weekly' }
          );
        })
        .catch(() => {
          // Use hardcoded defaults if API fails
          setReminderDefaults({ leadTime: '3m', repeat: 'weekly' });
        });
    }
  }, [initialValues?.id]);

  const [isReminderOpen, setIsReminderOpen] = useState(false);

  const documentSchema = z.object({
    name: z.string().min(1, t('validation.required', 'Name is required')),
    type: z.string().min(1, t('validation.required', 'Type is required')),
    customType: z.string().optional(),
    documentNumber: z.string().optional(),
    issueDate: z.date().optional(),
    expiryDate: z.date(),
    issuingAuthority: z.string().optional(),
    url: z.string().url(t('validation.urlInvalid', 'Invalid URL')).optional().or(z.literal('')),
    notes: z.string().optional(),
    isActive: z.boolean(),
    reminderLeadTime: z.string().optional().nullable(),
    reminderRepeat: z.string().optional().nullable(),
  });

  const form = useForm<DocumentFormValues>({
    resolver: zodResolver(documentSchema),
    defaultValues: {
      name: initialValues?.name || '',
      type: initialValues?.type || DocumentTypes.PASSPORT,
      customType: initialValues?.customType || '',
      documentNumber: initialValues?.documentNumber || '',
      issueDate: initialValues?.issueDate ? new Date(initialValues.issueDate) : undefined,
      expiryDate: initialValues?.expiryDate ? new Date(initialValues.expiryDate) : new Date(),
      issuingAuthority: initialValues?.issuingAuthority || '',
      url: initialValues?.url || '',
      notes: initialValues?.notes || '',
      isActive: initialValues?.isActive ?? true,
      // Use reminder defaults for new documents, otherwise use existing values
      reminderLeadTime: initialValues?.reminderLeadTime || reminderDefaults?.leadTime || null,
      reminderRepeat:
        initialValues?.reminderRepeat || reminderDefaults?.repeat || DocumentReminderRepeats.NONE,
    },
  });

  // Update form defaults when reminder defaults are loaded
  useEffect(() => {
    if (reminderDefaults && !initialValues?.id) {
      form.reset({
        name: '',
        type: DocumentTypes.PASSPORT,
        customType: '',
        documentNumber: '',
        issueDate: undefined,
        expiryDate: new Date(),
        issuingAuthority: '',
        url: '',
        notes: '',
        isActive: true,
        reminderLeadTime: reminderDefaults.leadTime,
        reminderRepeat: reminderDefaults.repeat,
      });
    }
  }, [reminderDefaults, initialValues?.id, form]);

  const [customTypes, setCustomTypes] = useState<{ value: string; label: string }[]>([]);
  const selectedType = useWatch({ control: form.control, name: 'type' });

  // Default types derived from translations
  const defaultTypes = DOCUMENT_TYPE_OPTIONS.filter((t) => t.value !== DocumentTypes.CUSTOM).map(
    (opt) => ({
      value: opt.value,
      label: t(opt.labelKey),
    })
  );

  // Fetch custom types only once
  useEffect(() => {
    fetch('/api/document-types')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          // We assume API returns raw names, we used them as value and label
          // We filter out any that conflict with defaults (by value)
          // But since defaults are now translated in UI, value is what matters.
          // The default values are 'passport', etc.
          const builtInValues: string[] = DOCUMENT_TYPE_OPTIONS.map((t) => t.value);

          const userTypes = data.data
            .map((t: { name: string }) => ({
              value: t.name,
              label: t.name,
            }))
            .filter((t: { value: string }) => !builtInValues.includes(t.value));

          setCustomTypes(userTypes);
        }
      })
      .catch((err: unknown) =>
        clientLogger.error('Failed to fetch document types', { context: 'DocumentForm', err })
      );
  }, []);

  const availableTypes = [...defaultTypes, ...customTypes];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('documents.name')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('documents.namePlaceholder', 'e.g. Passport, Driver License')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('documents.type')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('documents.type')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {availableTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                    <SelectItem value={DocumentTypes.CUSTOM}>{t('documents.custom')}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {selectedType === DocumentTypes.CUSTOM && (
          <FormField
            control={form.control}
            name="customType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('documents.custom')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('documents.customPlaceholder', 'Enter document type')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="documentNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('documents.documentNumber')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('documents.numberPlaceholder', 'ID, No., etc.')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="issuingAuthority"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('documents.issuingAuthority')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('documents.authorityPlaceholder', 'Who issued this?')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="issueDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>
                  {t('documents.issueDate')} {t('common.optional')}
                </FormLabel>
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
                          format(field.value, 'PPP')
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
                      disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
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
            name="expiryDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>{t('documents.expiryDate')}</FormLabel>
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
                          format(field.value, 'PPP')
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
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('documents.url')}</FormLabel>
              <FormControl>
                <Input
                  placeholder={t('documents.urlPlaceholder', 'https://example.com')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('documents.notes')}</FormLabel>
              <FormControl>
                <Input
                  placeholder={t('documents.notesPlaceholder', 'Additional information...')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">{t('subscriptions.active', 'Active')}</FormLabel>
                <div className="text-sm text-muted-foreground">
                  {t('documents.activeDesc', 'Disable to archive this document')}
                </div>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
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
                      <FormLabel>{t('reminders.leadTime.label')}</FormLabel>
                      <Select
                        onValueChange={(val) => field.onChange(val === 'none' ? null : val)}
                        value={field.value || 'none'}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('reminders.selectLeadTime')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">{t('reminders.leadTime.none')}</SelectItem>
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
                  name="reminderRepeat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('reminders.repeat.label')}</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || DocumentReminderRepeats.NONE}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('reminders.selectRepeat')} />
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
            </CollapsibleContent>
          </Collapsible>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              {t('actions.cancel')}
            </Button>
          )}
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {initialValues?.id ? t('actions.save') : t('actions.add')}
          </Button>
        </div>
      </form>
    </Form>
  );
}
