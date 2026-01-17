'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, Plus, MoreVertical } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { UserForm, UserFormValues } from '@/components/forms/user-form';
import { toast } from 'sonner';
import { useLocale } from '@/providers/locale-provider';
import { LocaleCode, UserTheme } from '@/config';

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
}

export default function AdminUsersPage() {
  const { t } = useLocale();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      console.error('Failed to fetch users:', error);
    } finally {
      setIsLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleDelete = async (userId: string) => {
    if (!confirm(t('admin.deleteConfirm', 'Are you sure you want to delete this user?'))) {
      return;
    }

    try {
      const response = await fetch(`/api/users/${userId}`, {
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
      console.error('Failed to delete user:', error);
      toast.error(t('admin.toasts.failedDelete', 'Failed to delete user'));
    }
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
      console.error('Failed to create user:', error);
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
      console.error('Failed to update user:', error);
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
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('admin.searchUsers', 'Search users...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                {t('admin.noUsers', 'No users found')}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('admin.table.name', 'Name')}</TableHead>
                      <TableHead>{t('admin.table.email', 'Email')}</TableHead>
                      <TableHead>{t('admin.table.role', 'Role')}</TableHead>
                      <TableHead>{t('admin.table.locale', 'Locale')}</TableHead>
                      <TableHead>{t('admin.table.created', 'Created')}</TableHead>
                      <TableHead className="text-right">
                        {t('admin.table.actions', 'Actions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge variant={getRoleBadgeVariant(user.role)}>{user.role}</Badge>
                        </TableCell>
                        <TableCell>{user.locale}</TableCell>
                        <TableCell>{format(new Date(user.createdAt), 'MMM d, yyyy')}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEditClick(user)}>
                                {t('actions.edit', 'Edit')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDelete(user.id)}
                              >
                                {t('actions.delete', 'Delete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedUser
                ? t('admin.editUser', 'Edit User')
                : t('admin.createUser', 'Create User')}
            </DialogTitle>
            <DialogDescription>
              {selectedUser
                ? t('admin.editUserDesc', 'Update user information and settings.')
                : t('admin.createUserDesc', 'Create a new user account.')}
            </DialogDescription>
          </DialogHeader>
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
        </DialogContent>
      </Dialog>
    </div>
  );
}
