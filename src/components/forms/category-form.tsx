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
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Smile } from 'lucide-react';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { useEffect } from 'react';
import { useLocale } from '@/providers/locale-provider';
import { Loader2 } from 'lucide-react';

const COLORS = [
  '#3b82f6', // Blue
  '#ef4444', // Red
  '#10b981', // Green
  '#8b5cf6', // Purple
  '#f59e0b', // Orange
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#6b7280', // Gray
  '#111827', // Dark
];

// Static schema for type inference
const _staticSchema = z.object({
  name: z.string(),
  color: z.string(),
  icon: z.string().nullable().optional(),
});

export type CategoryFormValues = z.infer<typeof _staticSchema>;

interface CategoryFormProps {
  initialValues?: Partial<CategoryFormValues>;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
}

export function CategoryForm({ initialValues, onSubmit, onCancel, isLoading }: CategoryFormProps) {
  const { t } = useLocale();

  const createCategorySchema = z.object({
    name: z.string().min(1, t('validation.required', 'Name is required')),
    color: z
      .string()
      .regex(/^#([0-9A-F]{3}){1,2}$/i, t('validation.genericError', 'Invalid color hex code')),
    icon: z.string().nullable().optional(),
  });

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(createCategorySchema),
    defaultValues: {
      name: initialValues?.name || '',
      color: initialValues?.color || COLORS[0],
      icon: initialValues?.icon || '',
    },
  });

  // Handle null icon values from database - convert to empty string
  useEffect(() => {
    if (initialValues?.icon === null) {
      form.setValue('icon', '');
    }
  }, [initialValues?.icon, form]);

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => onSubmit({ ...values, icon: values.icon || '' }))}
        className="space-y-6"
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('categories.name', 'Name')}</FormLabel>
              <FormControl>
                <Input placeholder={t('categories.namePlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="icon"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>{t('categories.iconEmoji', 'Icon (Emoji)')}</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant="outline"
                      role="combobox"
                      className={cn(
                        'w-full justify-between pl-3 font-normal',
                        !field.value && 'text-muted-foreground'
                      )}
                    >
                      {field.value ? (
                        <span className="flex items-center gap-2">
                          <span className="text-xl">{field.value}</span>
                          <span>{t('categories.icon', 'Icon')}</span>
                        </span>
                      ) : (
                        <span>{t('categories.icon', 'Icon')}</span>
                      )}
                      <Smile className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0" align="start">
                  <EmojiPicker
                    theme={EmojiTheme.AUTO}
                    onEmojiClick={(data) => field.onChange(data.emoji)}
                    width="100%"
                    height={350}
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="color"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('categories.color', 'Color')}</FormLabel>
              <FormControl>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={cn(
                        'w-8 h-8 rounded-full border-2 border-transparent transition-all',
                        field.value === color && 'ring-2 ring-offset-2 ring-primary border-white'
                      )}
                      style={{ backgroundColor: color }}
                      onClick={() => field.onChange(color)}
                    >
                      {field.value === color && (
                        <Check className="w-4 h-4 mx-auto text-white drop-shadow-sm" />
                      )}
                    </button>
                  ))}
                  <Input
                    type="color"
                    className="w-8 h-8 p-0 border-none rounded-full cursor-pointer h-10"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              {t('actions.cancel', 'Cancel')}
            </Button>
          )}
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              t('actions.save', 'Save')
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
