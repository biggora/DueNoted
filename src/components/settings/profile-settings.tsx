'use client';

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Globe, Monitor, DollarSign, Sun, Moon } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { CURRENCY_OPTIONS, LOCALE_OPTIONS, THEME_OPTIONS, UserThemes } from '@/config';

interface ProfileSettingsProps {
  name: string;
  locale: string;
  theme: string;
  currency: string;
  onChange: (settings: {
    name?: string;
    locale?: string;
    theme?: string;
    currency?: string;
  }) => void;
}

export function ProfileSettings({ name, locale, theme, currency, onChange }: ProfileSettingsProps) {
  const { t } = useLocale();

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="name">{t('settings.name', 'Name')}</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder={t('settings.namePlaceholder', 'Your name')}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="locale" className="flex items-center gap-2">
          <Globe className="h-4 w-4" />
          {t('settings.language', 'Language')}
        </Label>
        <Select value={locale} onValueChange={(value) => onChange({ locale: value })}>
          <SelectTrigger id="locale" className="bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LOCALE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="theme" className="flex items-center gap-2">
          <Monitor className="h-4 w-4" />
          {t('settings.theme', 'Theme')}
        </Label>
        <Select value={theme} onValueChange={(value) => onChange({ theme: value })}>
          <SelectTrigger id="theme" className="bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {THEME_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <div className="flex items-center gap-2">
                  {option.value === UserThemes.LIGHT && <Sun className="h-4 w-4" />}
                  {option.value === UserThemes.DARK && <Moon className="h-4 w-4" />}
                  {option.value === UserThemes.SYSTEM && <Monitor className="h-4 w-4" />}
                  {t(option.labelKey)}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="currency" className="flex items-center gap-2">
          <DollarSign className="h-4 w-4" />
          {t('settings.currency', 'Currency')}
        </Label>
        <Select value={currency} onValueChange={(value) => onChange({ currency: value })}>
          <SelectTrigger id="currency" className="bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CURRENCY_OPTIONS.map((currency) => (
              <SelectItem key={currency.value} value={currency.value}>
                {t(currency.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  );
}
