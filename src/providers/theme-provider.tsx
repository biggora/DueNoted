'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { UserTheme, UserThemes } from '@/config';

interface ThemeContextType {
  theme: UserTheme;
  setTheme: (theme: UserTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({
  children,
  defaultTheme = UserThemes.SYSTEM,
}: {
  children: ReactNode;
  defaultTheme?: UserTheme;
}) {
  const [theme, setThemeState] = useState<UserTheme>(defaultTheme);
  const applyTheme = (themeToApply: UserTheme) => {
    const root = document.documentElement;
    root.classList.remove(UserThemes.LIGHT, UserThemes.DARK);

    if (themeToApply === UserThemes.SYSTEM) {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
        ? UserThemes.DARK
        : UserThemes.LIGHT;
      root.classList.add(systemTheme);
    } else {
      root.classList.add(themeToApply);
    }
  };

  useEffect(() => {
    // Load theme from localStorage
    const savedTheme = localStorage.getItem('theme') as UserTheme | null;
    const effectiveTheme = savedTheme || defaultTheme;
    if (effectiveTheme !== theme) {
      // Sync theme from localStorage after hydration. This must run in an effect
      // (not in a useState initializer) to avoid SSR/client hydration mismatches.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setThemeState(effectiveTheme);
    }
    applyTheme(effectiveTheme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTheme = (newTheme: UserTheme) => {
    setThemeState(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme);
  };

  // Listen for system theme changes
  useEffect(() => {
    if (theme === UserThemes.SYSTEM) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => {
        const systemTheme = mediaQuery.matches ? UserThemes.DARK : UserThemes.LIGHT;
        document.documentElement.classList.remove(UserThemes.LIGHT, UserThemes.DARK);
        document.documentElement.classList.add(systemTheme);
      };

      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
