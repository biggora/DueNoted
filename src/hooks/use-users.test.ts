/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useUsers } from './use-users';
import { useUsersStore } from '@/store/use-users-store';

// Mock the store
vi.mock('@/store/use-users-store', () => ({
  useUsersStore: vi.fn((selector) => {
    const mockState = {
      users: [{ id: '1', email: 'test@example.com', name: 'Test User', role: 'USER' }],
      isLoading: false,
      error: null,
      fetchUsers: vi.fn(),
      createUser: vi.fn(),
      updateUser: vi.fn(),
      deleteUser: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useUsers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return users from store', () => {
    const { result } = renderHook(() => useUsers());

    expect(result.current.users).toEqual([
      { id: '1', email: 'test@example.com', name: 'Test User', role: 'USER' },
    ]);
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useUsers());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return error state', () => {
    const { result } = renderHook(() => useUsers());

    expect(result.current.error).toBeNull();
  });

  it('should provide fetchUsers function', () => {
    const { result } = renderHook(() => useUsers());

    expect(result.current.fetchUsers).toBeDefined();
    expect(typeof result.current.fetchUsers).toBe('function');
  });

  it('should provide createUser function', () => {
    const { result } = renderHook(() => useUsers());

    expect(result.current.createUser).toBeDefined();
    expect(typeof result.current.createUser).toBe('function');
  });

  it('should provide updateUser function', () => {
    const { result } = renderHook(() => useUsers());

    expect(result.current.updateUser).toBeDefined();
    expect(typeof result.current.updateUser).toBe('function');
  });

  it('should provide deleteUser function', () => {
    const { result } = renderHook(() => useUsers());

    expect(result.current.deleteUser).toBeDefined();
    expect(typeof result.current.deleteUser).toBe('function');
  });

  it('should call fetchUsers when invoked', () => {
    const mockFetchUsers = vi.fn();
    (
      useUsersStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          users: [],
          isLoading: false,
          error: null,
          fetchUsers: mockFetchUsers,
          createUser: vi.fn(),
          updateUser: vi.fn(),
          deleteUser: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useUsers());
    result.current.fetchUsers({ page: '1', limit: '10' });

    expect(mockFetchUsers).toHaveBeenCalledWith({ page: '1', limit: '10' });
  });

  it('should call fetchUsers without params when not provided', () => {
    const mockFetchUsers = vi.fn();
    (
      useUsersStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          users: [],
          isLoading: false,
          error: null,
          fetchUsers: mockFetchUsers,
          createUser: vi.fn(),
          updateUser: vi.fn(),
          deleteUser: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useUsers());
    result.current.fetchUsers();

    // The function is called with undefined, not no arguments
    expect(mockFetchUsers).toHaveBeenCalledWith(undefined);
  });
});
