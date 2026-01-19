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
import { DOCUMENT_TYPE_OPTIONS, DocumentTypes } from '@/config';
import { useLocale } from '@/providers/locale-provider';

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
});

export type DocumentFormValues = z.infer<typeof _staticSchema>;

interface DocumentFormProps {
  initialValues?: Record<string, any> | null; // eslint-disable-line @typescript-eslint/no-explicit-any
  onSubmit: (values: any) => Promise<void>; // eslint-disable-line @typescript-eslint/no-explicit-any
  onCancel?: () => void;
  isLoading?: boolean;
}

export function DocumentForm({ initialValues, onSubmit, onCancel, isLoading }: DocumentFormProps) {
  const { t } = useLocale();

  const formSchema = z.object({
    name: z.string().min(1, t('validation.required', 'Name is required')),
    type: z.string().min(1, t('validation.required', 'Type is required')),
    customType: z.string().optional(),
    documentNumber: z.string().optional(),
    issueDate: z.date().optional(),
    expiryDate: z.date(),
    issuingAuthority: z.string().optional(),
    url: z.string().url(t('validation.urlInvalid', 'Invalid URL')).optional().or(z.literal('')),
    notes: z.string().optional(),
  });

  const form = useForm<DocumentFormValues>({
    resolver: zodResolver(formSchema),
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
    },
  });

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
      .catch((err: unknown) => console.error('Failed to fetch types', err));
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
                          'w-full pl-3 text-left font-normal',
                          !field.value && 'text-muted-foreground'
                        )}
                      >
                        {field.value ? (
                          format(field.value, 'PPP')
                        ) : (
                          <span>{t('subscriptions.pickDate')}</span>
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
                          'w-full pl-3 text-left font-normal',
                          !field.value && 'text-muted-foreground'
                        )}
                      >
                        {field.value ? (
                          format(field.value, 'PPP')
                        ) : (
                          <span>{t('subscriptions.pickDate')}</span>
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
