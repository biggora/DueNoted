import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useAuthStore } from './use-auth-store';
import { User } from '@/types';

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

  it('should login successfully', async () => {
    const mockUser = { id: '1', email: 'test@example.com', name: 'Test User' } as unknown as User;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { user: mockUser } }),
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

  it('should refresh token', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useAuthStore.getState().refreshToken();

    expect(success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith('/api/auth/refresh', { method: 'POST' });
  });

  it('should handle refresh token failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
    });

    const success = await useAuthStore.getState().refreshToken();

    expect(success).toBe(false);
  });
});
