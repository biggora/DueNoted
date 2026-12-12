import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useAuthStore } from './use-auth-store';
import { User } from '@/types';
import { z } from 'zod';
import { registerSchema } from '@/lib/validation';

// Mock fetch globally
global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useAuthStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      providers: [],
    });
  });

  it('should have initial state', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.isAuthenticated).toBe(false);
    expect(state.providers).toEqual([]);
  });

  it('should setUser correctly', () => {
    const mockUser = { id: '1', email: 'test@example.com', name: 'Test User' } as unknown as User;
    useAuthStore.getState().setUser(mockUser);

    expect(useAuthStore.getState().user).toEqual(mockUser);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().isLoading).toBe(false);
  });

  it('should fetch auth providers', async () => {
    const mockProviders = [{ slug: 'google', name: 'Google' }];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockProviders }),
    });

    await useAuthStore.getState().fetchAuthProviders();

    expect(useAuthStore.getState().providers).toEqual(mockProviders);
    expect(mockFetch).toHaveBeenCalledWith('/api/auth/providers');
  });

  it('should check auth successfully', async () => {
    const mockUser = { id: '1', email: 'test@example.com', name: 'Test User' } as unknown as User;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockUser }),
    });

    await useAuthStore.getState().checkAuth();

    expect(useAuthStore.getState().user).toEqual(mockUser);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().isLoading).toBe(false);
  });

  it('should handle check auth failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
    });

    await useAuthStore.getState().checkAuth();

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('should recover the session when /api/auth/me returns 401 but refresh succeeds', async () => {
    const mockUser = { id: '1', email: 'test@example.com', name: 'Recovered User' } as User;

    mockFetch
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockUser }),
      });

    await useAuthStore.getState().checkAuth();

    expect(mockFetch).toHaveBeenNthCalledWith(1, '/api/auth/me');
    expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/auth/refresh', { method: 'POST' });
    expect(mockFetch).toHaveBeenNthCalledWith(3, '/api/auth/me');
    expect(useAuthStore.getState().user).toEqual(mockUser);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('should clear the session when refresh is unauthorized during auth recovery', async () => {
    useAuthStore.setState({ user: {} as User, isAuthenticated: true });

    mockFetch
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

    await useAuthStore.getState().checkAuth();

    expect(mockFetch).toHaveBeenNthCalledWith(1, '/api/auth/me');
    expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/auth/refresh', { method: 'POST' });
    expect(mockFetch).toHaveBeenNthCalledWith(3, '/api/auth/logout', { method: 'POST' });
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('should keep cookies intact when refresh fails transiently during auth recovery', async () => {
    useAuthStore.setState({ user: {} as User, isAuthenticated: true });

    mockFetch
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
      });

    await useAuthStore.getState().checkAuth();

    expect(mockFetch).toHaveBeenNthCalledWith(1, '/api/auth/me');
    expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/auth/refresh', { method: 'POST' });
    expect(mockFetch).not.toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('should login successfully', async () => {
    const mockUser = { id: '1', email: 'test@example.com', name: 'Test User' } as unknown as User;
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { user: mockUser } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockUser }),
      });

    const credentials = { email: 'test@example.com', password: 'password123' };
    const result = await useAuthStore.getState().login(credentials);

    expect(result).toEqual(mockUser);
    expect(useAuthStore.getState().user).toEqual(mockUser);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(credentials),
      })
    );
  });

  it('should load the sanitized profile from /api/auth/me after login', async () => {
    const responseUser = { id: '1', email: 'test@example.com' } as unknown as User;
    const meUser = { ...responseUser, notificationWebhooks: [{ id: 'legacy' }] } as unknown as User;
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { user: responseUser } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: meUser }),
      });

    const result = await useAuthStore
      .getState()
      .login({ email: 'test@example.com', password: 'password123' });

    expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/auth/me');
    expect(result).toEqual(meUser);
    expect(useAuthStore.getState().user).toEqual(meUser);
  });

  it('should fall back to the login response user when /api/auth/me fails', async () => {
    const responseUser = { id: '1', email: 'test@example.com' } as unknown as User;
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { user: responseUser } }),
      })
      .mockResolvedValueOnce({ ok: false, status: 500 });

    const result = await useAuthStore
      .getState()
      .login({ email: 'test@example.com', password: 'password123' });

    expect(result).toEqual(responseUser);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('should handle login error', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, message: 'Invalid credentials' }),
    });

    const credentials = { email: 'test@example.com', password: 'wrongpassword' };

    await expect(useAuthStore.getState().login(credentials)).rejects.toThrow('Invalid credentials');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('should logout correctly', async () => {
    useAuthStore.setState({ user: {} as unknown as User, isAuthenticated: true });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    await useAuthStore.getState().logout();

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(mockFetch).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
  });

  it('should clear session correctly', async () => {
    useAuthStore.setState({ user: {} as unknown as User, isAuthenticated: true });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    await useAuthStore.getState().clearSession();

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().isLoading).toBe(false);
    expect(mockFetch).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
  });

  it('should refresh token', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useAuthStore.getState().refreshToken();

    expect(success).toBe('success');
    expect(mockFetch).toHaveBeenCalledWith('/api/auth/refresh', { method: 'POST' });
  });

  it('should return unauthorized for 401 refresh failures', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
    });

    const success = await useAuthStore.getState().refreshToken();

    expect(success).toBe('unauthorized');
  });

  it('should return retryable for transient refresh failures', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 503,
    });

    const success = await useAuthStore.getState().refreshToken();

    expect(success).toBe('retryable');
  });

  it('should check auth with data.user instead of data.data', async () => {
    const mockUser = { id: '1', email: 'test@example.com' } as User;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, user: mockUser }),
    });

    await useAuthStore.getState().checkAuth();

    expect(useAuthStore.getState().user).toEqual(mockUser);
  });

  it('should handle register successfully', async () => {
    const mockUser = { id: '1', email: 'test@example.com' } as User;
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { user: mockUser } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockUser }),
      });

    const result = await useAuthStore
      .getState()
      .register({ email: 'test@example.com', password: 'password', name: 'Test' } as z.infer<
        typeof registerSchema
      >);

    expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/auth/me');
    expect(result).toEqual(mockUser);
    expect(useAuthStore.getState().user).toEqual(mockUser);
  });

  it('should handle register failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, message: 'Register failed' }),
    });

    await expect(
      useAuthStore.getState().register({} as z.infer<typeof registerSchema>)
    ).rejects.toThrow('Register failed');
  });

  it('should handle logout failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Logout failed'));
    await useAuthStore.getState().logout();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('should change password successfully', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, message: 'Password changed' }),
    });

    const result = await useAuthStore.getState().changePassword({ old: '1', new: '2' });
    expect(result.success).toBe(true);
  });

  it('should handle change password failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed'));
    const result = await useAuthStore.getState().changePassword({});
    expect(result.success).toBe(false);
  });

  it('should handle forgot password successfully', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, message: 'Sent' }),
    });

    const result = await useAuthStore.getState().forgotPassword('test@example.com');
    expect(result.success).toBe(true);
  });

  it('should handle forgot password failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed'));
    const result = await useAuthStore.getState().forgotPassword('test@example.com');
    expect(result.success).toBe(false);
  });

  it('should handle reset password successfully', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const result = await useAuthStore.getState().resetPassword({ token: '1', password: '2' });
    expect(result.success).toBe(true);
  });

  it('should handle update profile successfully', async () => {
    const mockUser = { id: '1', name: 'Updated' } as User;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockUser }),
    });

    const result = await useAuthStore.getState().updateProfile({ name: 'Updated' });
    expect(result.success).toBe(true);
    expect(useAuthStore.getState().user).toEqual(mockUser);
  });

  it('should handle update profile failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed'));
    const result = await useAuthStore.getState().updateProfile({});
    expect(result.success).toBe(false);
  });
});
