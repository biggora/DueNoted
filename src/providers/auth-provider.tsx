'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@/types';
import { useRouter } from 'next/navigation';

import { z } from 'zod';
import { loginSchema, registerSchema } from '@/lib/validation';
import { logger } from '@/lib/logger';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (data: z.infer<typeof loginSchema>) => Promise<void>;
  register: (data: z.infer<typeof registerSchema>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const handleSessionExpired = (message: string) => {
    setUser(null);
    toast.error(message);
    router.push('/login');
    router.refresh();
  };

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.data || data.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        logger.error({ msg: 'Failed to check auth', error });
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    checkAuth();
  }, []);

  // Silent refresh every 14 minutes
  useEffect(() => {
    const interval = setInterval(
      async () => {
        if (user) {
          try {
            const res = await fetch('/api/auth/refresh', { method: 'POST' });
            if (!res.ok) {
              logger.warn({ msg: 'Silent refresh failed', status: res.status });
              handleSessionExpired('Session expired. Please log in again.');
            }
          } catch (error) {
            logger.error({ msg: 'Silent refresh failed', error });
            handleSessionExpired('Session expired. Please log in again.');
          }
        }
      },
      14 * 60 * 1000
    );

    return () => clearInterval(interval);
  }, [handleSessionExpired, user]);

  const login = async (data: z.infer<typeof loginSchema>) => {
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
    setUser(responseData.data.user);
    router.push('/');
    router.refresh();
  };

  const register = async (data: z.infer<typeof registerSchema>) => {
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
    setUser(responseData.data.user);
    router.push('/');
    router.refresh();
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      router.push('/login');
      router.refresh();
    } catch (error) {
      logger.error({ msg: 'Logout failed', error });
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
