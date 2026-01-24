'use client';

import { useUsersStore, User } from '@/store/use-users-store';
import { useCallback } from 'react';

export type { User };

export function useUsers() {
  const users = useUsersStore((state) => state.users);
  const isLoading = useUsersStore((state) => state.isLoading);
  const error = useUsersStore((state) => state.error);

  const fetchUsersAction = useUsersStore((state) => state.fetchUsers);
  const createUser = useUsersStore((state) => state.createUser);
  const updateUser = useUsersStore((state) => state.updateUser);
  const deleteUser = useUsersStore((state) => state.deleteUser);

  const fetchUsers = useCallback(
    (params?: Record<string, string>) => {
      return fetchUsersAction(params);
    },
    [fetchUsersAction]
  );

  return {
    users,
    isLoading,
    error,
    fetchUsers,
    createUser,
    updateUser,
    deleteUser,
  };
}
