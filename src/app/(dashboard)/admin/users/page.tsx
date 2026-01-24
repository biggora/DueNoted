'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { UserForm, UserFormValues } from '@/components/forms/user-form';
import { toast } from 'sonner';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { LocaleCode, UserTheme } from '@/config';
import { DataTable } from '@/components/shared/data-table';
import { FormModal } from '@/components/shared/form-modal';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { clientLogger } from '@/lib/client-logger';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  locale: string;
  theme: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: string | 'user' | 'admin' | undefined;
}

export default function AdminUsersPage() {
  const { t } = useLocale();
  useDocumentTitle(t('admin.users', 'Users'));
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(search && { search }),
      });
      const response = await fetch(`/api/users?${params}`);
      const data = await response.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch (error) {
      clientLogger.error('Failed to fetch users', { context: 'AdminUsersPage', error });
    } finally {
      setIsLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleDelete = async () => {
    if (!deletingId) return;

    try {
      const response = await fetch(`/api/users/${deletingId}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('admin.toasts.userDeleted', 'User deleted successfully'));
        fetchUsers();
      } else {
        toast.error(data.message || t('admin.toasts.failedDelete', 'Failed to delete user'));
      }
    } catch (error) {
      clientLogger.error('Failed to delete user', { context: 'AdminUsersPage', error });
      toast.error(t('admin.toasts.failedDelete', 'Failed to delete user'));
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDelete = (userId: string) => {
    setDeletingId(userId);
  };

  const handleCreateUser = async (values: UserFormValues) => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('admin.toasts.userCreated', 'User created successfully'));
        setIsDialogOpen(false);
        fetchUsers();
      } else {
        toast.error(data.message || t('admin.toasts.failedCreate', 'Failed to create user'));
      }
    } catch (error) {
      clientLogger.error('Failed to create user', { context: 'AdminUsersPage', error });
      toast.error(t('admin.toasts.failedCreate', 'Failed to create user'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateUser = async (values: UserFormValues) => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/users/${selectedUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t('admin.toasts.userUpdated', 'User updated successfully'));
        setIsDialogOpen(false);
        setSelectedUser(null);
        fetchUsers();
      } else {
        toast.error(data.message || t('admin.toasts.failedUpdate', 'Failed to update user'));
      }
    } catch (error) {
      clientLogger.error('Failed to update user', { context: 'AdminUsersPage', error });
      toast.error(t('admin.toasts.failedUpdate', 'Failed to update user'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (user: User) => {
    setSelectedUser(user);
    setIsDialogOpen(true);
  };

  const handleAddClick = () => {
    setSelectedUser(null);
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedUser(null);
  };

  const getRoleBadgeVariant = (role: string) => {
    return role === 'admin' ? 'default' : 'secondary';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('admin.users', 'Admin - Users')}</h1>
        <p className="text-muted-foreground">{t('admin.manageUsers', 'Manage system users')}</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{t('admin.usersTitle', 'Users')}</CardTitle>
            <Button onClick={handleAddClick}>
              <Plus className="h-4 w-4 mr-2" />
              {t('admin.addUser', 'Add User')}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable<User>
            columns={[
              {
                header: t('admin.table.name', 'Name'),
                accessorKey: 'name',
                className: 'font-medium',
              },
              { header: t('admin.table.email', 'Email'), accessorKey: 'email' },
              {
                header: t('admin.table.role', 'Role'),
                accessorKey: 'role',
                cell: (user) => <Badge variant={getRoleBadgeVariant(user.role)}>{user.role}</Badge>,
              },
              { header: t('admin.table.locale', 'Locale'), accessorKey: 'locale' },
              {
                header: t('admin.table.created', 'Created'),
                accessorKey: 'createdAt',
                cell: (user) => format(new Date(user.createdAt), 'MMM d, yyyy'),
              },
            ]}
            data={users}
            isLoading={isLoading}
            search={search}
            onSearchChange={setSearch}
            rowKey="id"
            actions={[
              {
                label: t('actions.edit', 'Edit'),
                onClick: handleEditClick,
                icon: Edit,
              },
              {
                label: t('actions.delete', 'Delete'),
                onClick: (user) => confirmDelete(user.id),
                variant: 'destructive',
                icon: Trash2,
              },
            ]}
            emptyTitle={t('admin.noUsers', 'No users found')}
          />
        </CardContent>
      </Card>

      <FormModal
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        title={
          selectedUser ? t('admin.editUser', 'Edit User') : t('admin.createUser', 'Create User')
        }
        description={
          selectedUser
            ? t('admin.editUserDesc', 'Update user information and settings.')
            : t('admin.createUserDesc', 'Create a new user account.')
        }
      >
        <UserForm
          initialValues={
            selectedUser
              ? {
                  email: selectedUser.email,
                  name: selectedUser.name,
                  role: selectedUser.role,
                  locale: selectedUser.locale as LocaleCode,
                  theme: selectedUser.theme as UserTheme,
                  currency: selectedUser.currency,
                }
              : undefined
          }
          onSubmit={selectedUser ? handleUpdateUser : handleCreateUser}
          onCancel={handleDialogClose}
          isLoading={isSubmitting}
          isEdit={!!selectedUser}
        />
      </FormModal>

      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDelete}
        title={t('actions.confirm', 'Confirm Action')}
        description={t(
          'admin.deleteUserConfirm',
          'Are you sure you want to delete this user? This action cannot be undone.'
        )}
        variant="destructive"
      />
    </div>
  );
}
