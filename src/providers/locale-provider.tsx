'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type Locale = 'ru' | 'en';

interface LocaleContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, defaultValue?: string) => string;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

// Load translations
const loadTranslations = async (locale: Locale) => {
  const response = await fetch(`/locales/${locale}.json`);
  return await response.json();
};

export function LocaleProvider({
  children,
  defaultLocale = 'en',
}: {
  children: ReactNode;
  defaultLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(defaultLocale);
  const [translations, setTranslations] = useState<Record<string, unknown>>({});

  useEffect(() => {
    const initLocale = async () => {
      // Load locale from localStorage
      const savedLocale = localStorage.getItem('locale') as Locale | null;
      const localeToLoad = savedLocale || defaultLocale;

      if (localeToLoad !== locale) {
        setLocaleState(localeToLoad);
      }

      const trans = await loadTranslations(localeToLoad);
      setTranslations(trans);
    };

    initLocale();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocale = async (newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem('locale', newLocale);
    const trans = await loadTranslations(newLocale);
    setTranslations(trans);
  };

  const t = (key: string, defaultValue?: string): string => {
    const keys = key.split('.');
    let value: unknown = translations;
    for (const k of keys) {
      value = (value as Record<string, unknown>)?.[k];
      if (value === undefined) return defaultValue || key;
    }
    return (value as string) || defaultValue || key;
  };

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (context === undefined) {
    throw new Error('useLocale must be used within a LocaleProvider');
  }
  return context;
}
