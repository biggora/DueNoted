'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/use-auth-store';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';

const AUTH_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password'];

export function AuthListener() {
  const checkAuth = useAuthStore((state) => state.checkAuth);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const clearSession = useAuthStore((state) => state.clearSession);
  const user = useAuthStore((state) => state.user);
  const router = useRouter();
  const pathname = usePathname();
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname?.startsWith(route));

  // Initial check
  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (user && isAuthRoute) {
      router.replace('/');
    }
  }, [user, isAuthRoute, router]);

  // Silent refresh
  useEffect(() => {
    const interval = setInterval(
      async () => {
        if (user) {
          const refreshStatus = await refreshToken();
          if (refreshStatus === 'unauthorized') {
            await clearSession();
            toast.error('Session expired. Please log in again.');
            if (!isAuthRoute) {
              router.replace('/login');
            }
          }
        }
      },
      14 * 60 * 1000
    );

    return () => clearInterval(interval);
  }, [user, refreshToken, clearSession, isAuthRoute, router]);

  return null;
}
