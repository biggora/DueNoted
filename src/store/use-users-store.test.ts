import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useUsersStore, User } from './use-users-store';

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useUsersStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUsersStore.setState({
      users: [],
      isLoading: false,
      error: null,
    });
  });

  it('should have initial state', () => {
    const state = useUsersStore.getState();
    expect(state.users).toEqual([]);
    expect(state.isLoading).toBe(false);
  });

  it('should fetch users successfully', async () => {
    const mockUsers = [{ id: '1', email: 'admin@example.com', name: 'Admin' }] as User[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockUsers }),
    });

    await useUsersStore.getState().fetchUsers();

    expect(useUsersStore.getState().users).toEqual(mockUsers);
    expect(useUsersStore.getState().isLoading).toBe(false);
  });

  it('should create user and refetch', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [] }), // for refetch
    });

    const result = await useUsersStore
      .getState()
      .createUser({ name: 'New User', email: 'new@example.com' });

    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/users',
      expect.objectContaining({ method: 'POST' })
    );
    expect(mockFetch).toHaveBeenCalledTimes(2); // create + refetch
  });

  it('should update user and refetch', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [] }), // for refetch
    });

    const result = await useUsersStore.getState().updateUser('1', { name: 'Updated' });

    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/users/1',
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('should delete user and refetch', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [] }), // for refetch
    });

    const result = await useUsersStore.getState().deleteUser('1');

    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/users/1',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
