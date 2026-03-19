import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthListener } from './auth-listener';

const {
  mockCheckAuth,
  mockRefreshToken,
  mockClearSession,
  mockReplace,
  mockRefresh,
  mockToastError,
} = vi.hoisted(() => ({
  mockCheckAuth: vi.fn(),
  mockRefreshToken: vi.fn(),
  mockClearSession: vi.fn(),
  mockReplace: vi.fn(),
  mockRefresh: vi.fn(),
  mockToastError: vi.fn(),
}));

const mockNavigationState = vi.hoisted(() => ({
  state: {
    user: { id: 'user-1' } as { id: string } | null,
    pathname: '/dashboard',
  },
}));

vi.mock('@/store/use-auth-store', () => ({
  useAuthStore: vi.fn((selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      checkAuth: mockCheckAuth,
      refreshToken: mockRefreshToken,
      clearSession: mockClearSession,
      user: mockNavigationState.state.user,
    })
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
  }),
  usePathname: () => mockNavigationState.state.pathname,
}));

vi.mock('sonner', () => ({
  toast: {
    error: mockToastError,
  },
}));

describe('AuthListener', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockNavigationState.state.user = { id: 'user-1' };
    mockNavigationState.state.pathname = '/dashboard';
    mockRefreshToken.mockResolvedValue('success');
    mockClearSession.mockResolvedValue(undefined);
  });

  it('should run the initial auth check on mount', () => {
    render(<AuthListener />);

    expect(mockCheckAuth).toHaveBeenCalledTimes(1);
  });

  it('should redirect authenticated users away from auth routes', () => {
    mockNavigationState.state.pathname = '/login';

    render(<AuthListener />);

    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('should clear the session and redirect once when refresh is unauthorized', async () => {
    mockRefreshToken.mockResolvedValue('unauthorized');

    render(<AuthListener />);

    await act(async () => {
      vi.advanceTimersByTime(14 * 60 * 1000);
      await Promise.resolve();
    });

    expect(mockRefreshToken).toHaveBeenCalledTimes(1);
    expect(mockClearSession).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith('Session expired. Please log in again.');
    expect(mockReplace).toHaveBeenCalledWith('/login');
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('should avoid redirect loops on auth routes after session cleanup', async () => {
    mockNavigationState.state.pathname = '/login';
    mockRefreshToken.mockResolvedValue('unauthorized');

    render(<AuthListener />);

    await act(async () => {
      vi.advanceTimersByTime(14 * 60 * 1000);
      await Promise.resolve();
    });

    expect(mockClearSession).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalledWith('/login');
  });

  it('should avoid clearing the session on transient refresh failures', async () => {
    mockRefreshToken.mockResolvedValue('retryable');

    render(<AuthListener />);

    await act(async () => {
      vi.advanceTimersByTime(14 * 60 * 1000);
      await Promise.resolve();
    });

    expect(mockClearSession).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockToastError).not.toHaveBeenCalled();
  });
});
