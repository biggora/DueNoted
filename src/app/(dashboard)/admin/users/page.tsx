'use client';

import { useEffect, useState } from 'react';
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
import { useUsers, User } from '@/hooks/use-users';

export default function AdminUsersPage() {
  const { t } = useLocale();
  useDocumentTitle(t('admin.users', 'Users'));
  const { users, isLoading, fetchUsers, createUser, updateUser, deleteUser } = useUsers();
  const [search, setSearch] = useState('');
  const [page] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers({
      page: page.toString(),
      limit: '20',
      ...(search && { search }),
    });
  }, [fetchUsers, page, search]);

  const handleDelete = async () => {
    if (!deletingId) return;

    const result = await deleteUser(deletingId);
    if (result.success) {
      toast.success(t('admin.toasts.userDeleted', 'User deleted successfully'));
    } else {
      toast.error(result.message || t('admin.toasts.failedDelete', 'Failed to delete user'));
    }
    setDeletingId(null);
  };

  const confirmDelete = (userId: string) => {
    setDeletingId(userId);
  };

  const handleCreateUser = async (values: UserFormValues) => {
    setIsSubmitting(true);
    const result = await createUser(values as unknown as Record<string, unknown>);
    if (result.success) {
      toast.success(t('admin.toasts.userCreated', 'User created successfully'));
      setIsDialogOpen(false);
    } else {
      toast.error(result.message || t('admin.toasts.failedCreate', 'Failed to create user'));
    }
    setIsSubmitting(false);
  };

  const handleUpdateUser = async (values: UserFormValues) => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    const result = await updateUser(selectedUser.id, values as unknown as Record<string, unknown>);
    if (result.success) {
      toast.success(t('admin.toasts.userUpdated', 'User updated successfully'));
      setIsDialogOpen(false);
      setSelectedUser(null);
    } else {
      toast.error(result.message || t('admin.toasts.failedUpdate', 'Failed to update user'));
    }
    setIsSubmitting(false);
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

  const formatCreatedAt = (createdAt: string) => format(new Date(createdAt), 'MMM d, yyyy');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('admin.users', 'Admin - Users')}</h1>
        <p className="text-muted-foreground">{t('admin.manageUsers', 'Manage system users')}</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>{t('admin.usersTitle', 'Users')}</CardTitle>
            <Button onClick={handleAddClick} className="w-full sm:w-auto">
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
                cell: (user) => formatCreatedAt(user.createdAt),
              },
            ]}
            data={users}
            isLoading={isLoading}
            search={search}
            onSearchChange={setSearch}
            rowKey="id"
            mobileCardLabel={t('admin.users', 'Users')}
            mobileCard={(user) => (
              <div className="rounded-xl border border-border bg-card p-4 pr-12">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-3">
                    <div className="space-y-2">
                      <div className="font-medium text-foreground">{user.name}</div>
                      <p className="text-sm text-muted-foreground break-all">{user.email}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={getRoleBadgeVariant(user.role)}>{user.role}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {t('admin.table.locale', 'Locale')}: {user.locale}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t('admin.table.created', 'Created')}: {formatCreatedAt(user.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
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
