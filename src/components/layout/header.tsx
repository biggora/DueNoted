'use client';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { usePathname } from 'next/navigation';
import { useTheme } from '@/providers/theme-provider';
import { useLocale } from '@/providers/locale-provider';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Moon, Sun, Monitor, Languages } from 'lucide-react';
import { UserThemes } from '@/config';
import { CronStatus } from './cron-status';

export function Header() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);
  const { theme, setTheme } = useTheme();
  const { t, locale, setLocale } = useLocale();

  // Determine title based on current route segment
  const segment = segments.length > 0 ? segments[segments.length - 1] : 'dashboard';
  // Try to find translation for the segment, otherwise fallback to capitalized segment
  // Note: We use a simple heuristic here. We assume common routes map to common.* keys.
  // Ideally, we'd have a route-to-title map.
  const titleKey = `common.${segment}` as const;
  // A simplified way to check if a translation exists would be good,
  // but for now we just try to translate and if it returns the key (or similar), we might want fallback.
  // Our simple t() implementation typically returns the key if missing?
  // Actually the current t() just does a lookup.
  // Let's assume common routes are covered.
  const routeTitle =
    t(titleKey) !== titleKey ? t(titleKey) : segment.charAt(0).toUpperCase() + segment.slice(1);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-card px-4 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <h1 className="text-sm font-semibold capitalize">{routeTitle}</h1>
      </div>
      <div className="flex items-center gap-4">
        <CronStatus />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              {theme === UserThemes.LIGHT && <Sun className="h-4 w-4" />}
              {theme === UserThemes.DARK && <Moon className="h-4 w-4" />}
              {theme === UserThemes.SYSTEM && <Monitor className="h-4 w-4" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setTheme('light')}>
              <Sun className="mr-2 h-4 w-4" />
              {t('settings.light')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme('dark')}>
              <Moon className="mr-2 h-4 w-4" />
              {t('settings.dark')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme(UserThemes.SYSTEM)}>
              <Monitor className="mr-2 h-4 w-4" />
              {t('settings.system')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Separator orientation="vertical" className="h-4 hidden sm:block" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-9 w-9 px-0 sm:w-auto sm:px-3">
              <Languages className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline text-xs font-medium uppercase">{locale}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setLocale('ru')}>
              <span className="mr-2">RU</span>
              Русский
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLocale('en')}>
              <span className="mr-2">EN</span>
              English
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
