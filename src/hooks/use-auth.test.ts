/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAuth } from './use-auth';
import { useAuthStore } from '@/store/use-auth-store';

// Mock next/navigation
const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  })),
}));

// Mock the store
vi.mock('@/store/use-auth-store', () => ({
  useAuthStore: vi.fn((selector) => {
    const mockState = {
      user: { id: '1', email: 'test@example.com', role: 'USER' },
      isLoading: false,
      isAuthenticated: true,
      providers: [],
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      changePassword: vi.fn(),
      fetchAuthProviders: vi.fn(),
      forgotPassword: vi.fn(),
      resetPassword: vi.fn(),
      updateProfile: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return user from store', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.user).toEqual({
      id: '1',
      email: 'test@example.com',
      role: 'USER',
    });
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return authentication status', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should return providers', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.providers).toEqual([]);
  });

  it('should provide login function', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.login).toBeDefined();
    expect(typeof result.current.login).toBe('function');
  });

  it('should call login and redirect on successful login', async () => {
    const mockLogin = vi.fn().mockResolvedValue(undefined);
    (
      useAuthStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          user: null,
          isLoading: false,
          isAuthenticated: false,
          providers: [],
          login: mockLogin,
          register: vi.fn(),
          logout: vi.fn(),
          changePassword: vi.fn(),
          fetchAuthProviders: vi.fn(),
          forgotPassword: vi.fn(),
          resetPassword: vi.fn(),
          updateProfile: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useAuth());
    const loginData = { email: 'test@example.com', password: 'password123' };

    await result.current.login(loginData);

    expect(mockLogin).toHaveBeenCalledWith(loginData);
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('should not redirect on failed login', async () => {
    const mockLogin = vi.fn().mockRejectedValue(new Error('Invalid credentials'));
    (
      useAuthStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          user: null,
          isLoading: false,
          isAuthenticated: false,
          providers: [],
          login: mockLogin,
          register: vi.fn(),
          logout: vi.fn(),
          changePassword: vi.fn(),
          fetchAuthProviders: vi.fn(),
          forgotPassword: vi.fn(),
          resetPassword: vi.fn(),
          updateProfile: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useAuth());
    const loginData = { email: 'test@example.com', password: 'password123' };

    await expect(result.current.login(loginData)).rejects.toThrow('Invalid credentials');

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('should provide register function', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.register).toBeDefined();
    expect(typeof result.current.register).toBe('function');
  });

  it('should call register and redirect on successful registration', async () => {
    const mockRegister = vi.fn().mockResolvedValue(undefined);
    (
      useAuthStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          user: null,
          isLoading: false,
          isAuthenticated: false,
          providers: [],
          login: vi.fn(),
          register: mockRegister,
          logout: vi.fn(),
          changePassword: vi.fn(),
          fetchAuthProviders: vi.fn(),
          forgotPassword: vi.fn(),
          resetPassword: vi.fn(),
          updateProfile: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useAuth());
    const registerData = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
    };

    await result.current.register(registerData);

    expect(mockRegister).toHaveBeenCalledWith(registerData);
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('should not redirect on failed registration', async () => {
    const mockRegister = vi.fn().mockRejectedValue(new Error('Registration failed'));
    (
      useAuthStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          user: null,
          isLoading: false,
          isAuthenticated: false,
          providers: [],
          login: vi.fn(),
          register: mockRegister,
          logout: vi.fn(),
          changePassword: vi.fn(),
          fetchAuthProviders: vi.fn(),
          forgotPassword: vi.fn(),
          resetPassword: vi.fn(),
          updateProfile: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useAuth());
    const registerData = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
    };

    await expect(result.current.register(registerData)).rejects.toThrow('Registration failed');

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('should provide logout function', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.logout).toBeDefined();
    expect(typeof result.current.logout).toBe('function');
  });

  it('should call logout and redirect to login', async () => {
    const mockLogout = vi.fn().mockResolvedValue(undefined);
    (
      useAuthStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          user: { id: '1', email: 'test@example.com', role: 'USER' },
          isLoading: false,
          isAuthenticated: true,
          providers: [],
          login: vi.fn(),
          register: vi.fn(),
          logout: mockLogout,
          changePassword: vi.fn(),
          fetchAuthProviders: vi.fn(),
          forgotPassword: vi.fn(),
          resetPassword: vi.fn(),
          updateProfile: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useAuth());

    await result.current.logout();

    expect(mockLogout).toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/login');
  });

  it('should not redirect on failed logout', async () => {
    const mockLogout = vi.fn().mockRejectedValue(new Error('Logout failed'));
    (
      useAuthStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          user: { id: '1', email: 'test@example.com', role: 'USER' },
          isLoading: false,
          isAuthenticated: true,
          providers: [],
          login: vi.fn(),
          register: vi.fn(),
          logout: mockLogout,
          changePassword: vi.fn(),
          fetchAuthProviders: vi.fn(),
          forgotPassword: vi.fn(),
          resetPassword: vi.fn(),
          updateProfile: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useAuth());

    await expect(result.current.logout()).rejects.toThrow('Logout failed');

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('should provide changePassword function', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.changePassword).toBeDefined();
    expect(typeof result.current.changePassword).toBe('function');
  });

  it('should provide fetchAuthProviders function', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.fetchAuthProviders).toBeDefined();
    expect(typeof result.current.fetchAuthProviders).toBe('function');
  });

  it('should provide forgotPassword function', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.forgotPassword).toBeDefined();
    expect(typeof result.current.forgotPassword).toBe('function');
  });

  it('should provide resetPassword function', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.resetPassword).toBeDefined();
    expect(typeof result.current.resetPassword).toBe('function');
  });

  it('should provide updateProfile function', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.updateProfile).toBeDefined();
    expect(typeof result.current.updateProfile).toBe('function');
  });
});
