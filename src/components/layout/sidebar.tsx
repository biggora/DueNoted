'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import {
  Home,
  CreditCard,
  FileText,
  Folder,
  Settings,
  Users,
  LogOut,
  Cog,
  Tags,
  Bell,
  Calendar,
  Plug,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useLocale } from '@/providers/locale-provider';
import { UserRoles } from '@/config';
import { APP_NAME } from '@/lib/constants';

export function AppSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { t } = useLocale();

  const items = [
    { title: t('common.dashboard'), url: '/', icon: Home },
    { title: t('common.subscriptions'), url: '/subscriptions', icon: CreditCard },
    { title: t('common.documents'), url: '/documents', icon: FileText },
    { title: t('common.reminders'), url: '/reminders', icon: Calendar },
    { title: t('common.notifications'), url: '/notifications', icon: Bell },
    { title: t('common.categories'), url: '/categories', icon: Folder },
    { title: t('common.settings'), url: '/settings', icon: Settings },
  ];

  const adminItems = [
    { title: t('common.users'), url: '/admin/users', icon: Users },
    { title: t('common.categories'), url: '/admin/categories', icon: Tags },
    { title: t('common.settings'), url: '/admin/settings', icon: Cog },
    {
      title: t('admin.integrations.title', 'Integrations'),
      url: '/admin/integrations',
      icon: Plug,
    },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg">
            <Image src="/logo.png" alt={APP_NAME} fill className="object-contain" sizes="32px" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-semibold">{t('common.appName')}</span>
            <span className="truncate text-xs">{t('common.appSlogan')}</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t('common.appName')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={pathname === item.url} tooltip={item.title}>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {user?.role === UserRoles.ADMIN && (
          <SidebarGroup>
            <SidebarGroupLabel>{t('common.admin')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.url}
                      tooltip={item.title}
                    >
                      <Link href={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={logout} tooltip={t('auth.logout')}>
              <LogOut />
              <span>{t('auth.logout')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
