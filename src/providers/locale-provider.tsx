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
  try {
    const response = await fetch(`/locales/${locale}.json`);
    if (!response.ok) {
      console.error(`Failed to load translations for ${locale}:Status ${response.status}`);
      return {};
    }
    return await response.json();
  } catch (error) {
    console.error(`Error loading translations for ${locale}:`, error);
    return {};
  }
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
  const [isLoaded, setIsLoaded] = useState(false);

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
      setIsLoaded(true);
    };

    initLocale();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocale = async (newLocale: Locale) => {
    setIsLoaded(false); // Show loading state when switching (optional, might want to keep old text until new ready)
    setLocaleState(newLocale);
    localStorage.setItem('locale', newLocale);
    const trans = await loadTranslations(newLocale);
    setTranslations(trans);
    setIsLoaded(true);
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

  if (!isLoaded) {
    // You might want to render a global loading spinner here
    // For now, we return null to prevent raw keys flash
    return null;
  }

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
