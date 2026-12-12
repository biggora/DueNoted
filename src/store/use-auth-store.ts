import { create } from 'zustand';
import { User } from '@/types';
import { z } from 'zod';
import { loginSchema, registerSchema } from '@/lib/validation';
import { clientLogger } from '@/lib/client-logger';

export type RefreshTokenStatus = 'success' | 'unauthorized' | 'retryable';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  providers: Array<{ slug: string; name: string }>;
}

interface AuthActions {
  setUser: (user: User | null) => void;
  clearSession: () => Promise<void>;
  checkAuth: () => Promise<void>;
  login: (data: z.infer<typeof loginSchema>) => Promise<User>;
  register: (data: z.infer<typeof registerSchema>) => Promise<User>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<RefreshTokenStatus>;
  changePassword: (data: Record<string, string>) => Promise<{ success: boolean; message?: string }>;
  fetchAuthProviders: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message?: string }>;
  resetPassword: (data: Record<string, string>) => Promise<{ success: boolean; message?: string }>;
  updateProfile: (data: Record<string, unknown>) => Promise<{ success: boolean; message?: string }>;
}

export const useAuthStore = create<AuthState & AuthActions>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  providers: [],

  setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false }),

  clearSession: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      clientLogger.error('Session cleanup failed', { error });
    } finally {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  fetchAuthProviders: async () => {
    try {
      const res = await fetch('/api/auth/providers');
      const data = await res.json();
      if (data.success) {
        set({ providers: data.data });
      }
    } catch (error) {
      clientLogger.error('Failed to fetch auth providers', { error });
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      let res = await fetch('/api/auth/me');
      let refreshStatus: RefreshTokenStatus | null = null;

      if (res.status === 401) {
        refreshStatus = await get().refreshToken();
        if (refreshStatus === 'success') {
          res = await fetch('/api/auth/me');
        }
      }

      if (res.ok) {
        const data = await res.json();
        const user = data.data || data.user;
        set({ user, isAuthenticated: !!user });
        return;
      }

      if (res.status === 401) {
        if (refreshStatus === 'unauthorized') {
          await get().clearSession();
          return;
        }

        set({ user: null, isAuthenticated: false });
        return;
      }

      set({ user: null, isAuthenticated: false });
    } catch (error) {
      clientLogger.error('Failed to check auth', { error });
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  login: async (data) => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || error.error || 'Login failed');
      }

      const responseData = await res.json();
      const responseUser = responseData.data.user;
      // Load the sanitized profile (incl. webhook targets) from /api/auth/me.
      await get().checkAuth();
      const user = get().user ?? responseUser;
      set({ user, isAuthenticated: true });
      return user;
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (data) => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || error.error || 'Registration failed');
      }

      const responseData = await res.json();
      const responseUser = responseData.data.user;
      // Load the sanitized profile (incl. webhook targets) from /api/auth/me.
      await get().checkAuth();
      const user = get().user ?? responseUser;
      set({ user, isAuthenticated: true });
      return user;
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    await get().clearSession();
  },

  refreshToken: async () => {
    try {
      const res = await fetch('/api/auth/refresh', { method: 'POST' });
      if (!res.ok) {
        clientLogger.warn('Silent refresh failed', { status: res.status });
        return res.status === 401 ? 'unauthorized' : 'retryable';
      }
      return 'success';
    } catch (error) {
      clientLogger.error('Silent refresh failed', { error });
      return 'retryable';
    }
  },
  changePassword: async (data: Record<string, string>) => {
    try {
      const res = await fetch('/api/auth/me/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const responseData = await res.json();
      return {
        success: responseData.success,
        message: responseData.message,
      };
    } catch (error) {
      clientLogger.error('Password change failed', { error });
      return { success: false, message: 'Failed to change password' };
    }
  },

  forgotPassword: async (email: string) => {
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const responseData = await res.json();
      return {
        success: responseData.success,
        message: responseData.message || responseData.error,
      };
    } catch (error) {
      clientLogger.error('Forgot password failed', { error });
      return { success: false, message: 'Failed to send reset link' };
    }
  },

  resetPassword: async (data: Record<string, string>) => {
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const responseData = await res.json();
      return {
        success: responseData.success,
        message: responseData.message || responseData.error,
      };
    } catch (error) {
      clientLogger.error('Reset password failed', { error });
      return { success: false, message: 'Failed to reset password' };
    }
  },

  updateProfile: async (data: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const responseData = await res.json();
      if (responseData.success) {
        // Update local user state
        const user = responseData.data || responseData.user;
        set({ user });
      }
      return {
        success: responseData.success,
        message: responseData.message,
      };
    } catch (error) {
      clientLogger.error('Profile update failed', { error });
      return { success: false, message: 'Failed to update profile' };
    }
  },
}));
