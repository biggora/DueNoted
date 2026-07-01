'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { DEFAULT_LOCALE, type LocaleCode } from '@/config';
import { clientLogger } from '@/lib/client-logger';
import { ru, enUS } from 'date-fns/locale';
import type { Locale } from 'date-fns';

interface LocaleContextType {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
  t: (
    key: string,
    params?: Record<string, string | number> | string,
    defaultValue?: string
  ) => string;
  dateFnsLocale: Locale;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);
const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function persistLocale(locale: LocaleCode) {
  localStorage.setItem('locale', locale);
  document.cookie = `locale=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
}

// Load translations
const loadTranslations = async (locale: LocaleCode) => {
  try {
    const response = await fetch(`/locales/${locale}.json`);
    if (!response.ok) {
      clientLogger.error(`Failed to load translations for ${locale}: Status ${response.status}`, {
        context: 'LocaleProvider',
        locale,
        status: response.status,
      });
      return {};
    }
    return await response.json();
  } catch (error) {
    clientLogger.error(`Error loading translations for ${locale}`, {
      context: 'LocaleProvider',
      locale,
      error,
    });
    return {};
  }
};

export function LocaleProvider({
  children,
  defaultLocale = DEFAULT_LOCALE,
}: {
  children: ReactNode;
  defaultLocale?: LocaleCode;
}) {
  const [locale, setLocaleState] = useState<LocaleCode>(defaultLocale);
  const [translations, setTranslations] = useState<Record<string, unknown>>({});
  const [isLoaded, setIsLoaded] = useState(false);

  const dateFnsLocale = locale === 'ru' ? ru : enUS;

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    document.documentElement.lang = locale;
    document.documentElement.dir = 'ltr';
  }, [isLoaded, locale]);

  useEffect(() => {
    const initLocale = async () => {
      // Load locale from localStorage
      const savedLocale = localStorage.getItem('locale') as LocaleCode | null;
      const localeToLoad = savedLocale || defaultLocale;

      persistLocale(localeToLoad);

      if (localeToLoad !== locale) {
        setLocaleState(localeToLoad);
      }

      const trans = await loadTranslations(localeToLoad);
      setTranslations(trans);
      setIsLoaded(true);
    };

    initLocale();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocale = async (newLocale: LocaleCode) => {
    setIsLoaded(false);
    setLocaleState(newLocale);
    persistLocale(newLocale);
    const trans = await loadTranslations(newLocale);
    setTranslations(trans);
    setIsLoaded(true);
  };

  const t = (
    key: string,
    params?: Record<string, string | number> | string,
    defaultValue?: string
  ): string => {
    let actualParams: Record<string, string | number> = {};
    let actualDefaultValue = defaultValue;

    if (typeof params === 'string') {
      actualDefaultValue = params;
    } else if (params) {
      actualParams = params;
    }

    const keys = key.split('.');
    let value: unknown = translations;
    for (const k of keys) {
      value = (value as Record<string, unknown>)?.[k];
      if (value === undefined) return actualDefaultValue || key;
    }

    if (typeof value !== 'string') return actualDefaultValue || key;

    // Replace placeholders like {name}, {date}, {days}, {appName}
    return value.replace(/\{(\w+)\}/g, (_match, paramKey) => {
      return actualParams[paramKey] !== undefined
        ? String(actualParams[paramKey])
        : `{${paramKey}}`;
    });
  };

  if (!isLoaded) {
    return null;
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t, dateFnsLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (context === undefined) {
    throw new Error('useLocale must be used within a LocaleProvider');
  }
  return context;
}
