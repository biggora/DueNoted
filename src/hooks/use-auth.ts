import { useAuthStore } from '@/store/use-auth-store';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { z } from 'zod';
import { loginSchema, registerSchema } from '@/lib/validation';

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const providers = useAuthStore((state) => state.providers);

  const loginAction = useAuthStore((state) => state.login);
  const registerAction = useAuthStore((state) => state.register);
  const logoutAction = useAuthStore((state) => state.logout);
  const changePassword = useAuthStore((state) => state.changePassword);
  const fetchAuthProviders = useAuthStore((state) => state.fetchAuthProviders);
  const forgotPassword = useAuthStore((state) => state.forgotPassword);
  const resetPassword = useAuthStore((state) => state.resetPassword);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  const router = useRouter();

  const login = useCallback(
    async (data: z.infer<typeof loginSchema>) => {
      await loginAction(data);
      router.push('/');
      router.refresh();
    },
    [loginAction, router]
  );

  const register = useCallback(
    async (data: z.infer<typeof registerSchema>) => {
      await registerAction(data);
      router.push('/');
      router.refresh();
    },
    [registerAction, router]
  );

  const logout = useCallback(async () => {
    await logoutAction();
    router.push('/login');
    router.refresh();
  }, [logoutAction, router]);

  return {
    user,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    changePassword,
    providers,
    fetchAuthProviders,
    forgotPassword,
    resetPassword,
    updateProfile,
  };
}
