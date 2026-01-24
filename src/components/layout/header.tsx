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

const ROUTE_TITLES: Record<string, string> = {
  '/': 'common.dashboard',
  '/dashboard': 'common.dashboard',
  '/subscriptions': 'subscriptions.title',
  '/subscriptions/add': 'subscriptions.add',
  '/documents': 'documents.title',
  '/documents/add': 'documents.add',
  '/reminders': 'reminders.title',
  '/categories': 'categories.title',
  '/notifications': 'notifications.title',
  '/settings': 'settings.title',
  '/admin': 'common.admin',
  '/admin/users': 'admin.users',
  '/admin/categories': 'admin.categories',
  '/admin/settings': 'admin.settings',
  '/admin/integrations': 'admin.integrations',
};

export function Header() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { t, locale, setLocale } = useLocale();

  // Determine title based on current route
  let routeTitle = '';

  // 1. Check exact match
  if (ROUTE_TITLES[pathname]) {
    routeTitle = t(ROUTE_TITLES[pathname]);
    // Fallback if translation key equals result (and it's not a dynamic title that might be missing)
    if (routeTitle === ROUTE_TITLES[pathname]) {
      // Try to make it readable if it's just the key
      const parts = routeTitle.split('.');
      const lastPart = parts[parts.length - 1];
      routeTitle = lastPart.charAt(0).toUpperCase() + lastPart.slice(1);
    }
  } else {
    // 2. Check dynamic patterns
    if (pathname.startsWith('/subscriptions/')) {
      routeTitle = t('subscriptions.details', 'Subscription Details');
    } else if (pathname.startsWith('/documents/')) {
      routeTitle = t('documents.details', 'Document Details');
    } else {
      // 3. Fallback to last segment
      const segment = pathname.split('/').filter(Boolean).pop() || 'dashboard';
      const titleKey = `common.${segment}`;
      const translated = t(titleKey);
      routeTitle =
        translated !== titleKey ? translated : segment.charAt(0).toUpperCase() + segment.slice(1);
    }
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-card px-4 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
      <div className="flex items-center gap-2">
        <SidebarTrigger
          className="-ml-1"
          aria-label={t('common.toggleSidebar', 'Toggle Sidebar')}
        />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <h1 className="text-sm font-semibold capitalize">{routeTitle}</h1>
      </div>
      <div className="flex items-center gap-4">
        <CronStatus />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              aria-label={t('common.toggleTheme', 'Toggle theme')}
            >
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
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-9 px-0 sm:w-auto sm:px-3"
              aria-label={t('common.changeLanguage', 'Change language')}
            >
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
