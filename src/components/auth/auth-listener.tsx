'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/use-auth-store';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export function AuthListener() {
  const checkAuth = useAuthStore((state) => state.checkAuth);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const router = useRouter();

  // Initial check
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Silent refresh
  useEffect(() => {
    const interval = setInterval(
      async () => {
        if (user) {
          const success = await refreshToken();
          if (!success) {
            setUser(null);
            toast.error('Session expired. Please log in again.');
            router.push('/login');
            router.refresh();
          }
        }
      },
      14 * 60 * 1000
    );

    return () => clearInterval(interval);
  }, [user, refreshToken, setUser, router]);

  return null;
}
