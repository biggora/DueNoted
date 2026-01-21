'use client';

import { useState, useMemo } from 'react';
import { useNotifications } from '@/hooks/use-notifications';
import { Button } from '@/components/ui/button';
import {
  Bell,
  Check,
  Trash2,
  Loader2,
  AlertTriangle,
  BellRing,
  Mail,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { formatDistanceToNow, isToday } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { toast } from 'sonner';
import { Settings, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useDocumentTitle } from '@/hooks/use-document-title';

export default function NotificationsPage() {
  const { t } = useLocale();
  useDocumentTitle(t('notifications.title'));
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterRead, setFilterRead] = useState<string>('all');
  const limit = 10;

  const {
    notifications,
    unreadCount,
    isLoading,
    pagination,
    markAsRead,
    markAsUnread,
    markAllAsRead,
    deleteNotification,
    clearAll,
  } = useNotifications({
    page,
    limit,
    type: filterType === 'all' ? undefined : (filterType as 'info' | 'warning' | 'danger'),
    isRead: filterRead === 'all' ? undefined : filterRead === 'read',
    pollingInterval: 0,
  });

  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Calculate stats
  const stats = useMemo(() => {
    // These will only reflect the current page/filter
    const urgentAlerts = notifications.filter((n) => n.type === 'danger').length;
    const todayActivity = notifications.filter((n) => isToday(new Date(n.createdAt))).length;

    // Use pagination total if available and no filters are applied, otherwise current list length
    const total = pagination?.total || notifications.length;

    return { urgentAlerts, total, unread: unreadCount, todayActivity };
  }, [notifications, pagination, unreadCount]);

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    toast.success(t('notifications.markedAllRead', 'All notifications marked as read'));
  };

  const handleClearAll = async () => {
    await clearAll();
    setClearDialogOpen(false);
    toast.success(t('notifications.clearedAll', 'All notifications cleared'));
  };

  const handleDelete = async () => {
    if (deletingId) {
      await deleteNotification(deletingId);
      setDeletingId(null);
      toast.success(t('notifications.deleted', 'Notification deleted'));
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'danger':
        return AlertTriangle;
      case 'warning':
        return BellRing;
      case 'info':
      default:
        return Bell;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'danger':
        return 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400';
      case 'warning':
        return 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400';
      case 'info':
      default:
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {t('notifications.title', 'Notifications')}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t('notifications.subtitle', 'Stay updated on your subscriptions and documents')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            className="text-primary hover:text-primary"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
          >
            <Check className="w-4 h-4 mr-2" />
            {t('notifications.markAllRead', 'Mark All Read')}
          </Button>
          <Button
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => setClearDialogOpen(true)}
            disabled={pagination?.total === 0}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            {t('notifications.clearAll', 'Clear All')}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats.urgentAlerts}</div>
          <div className="text-sm text-muted-foreground">
            {t('notifications.urgentAlerts', 'Urgent Alerts')}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
              <Bell className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats.total}</div>
          <div className="text-sm text-muted-foreground">
            {t('notifications.total', 'Total Notifications')}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <Mail className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats.unread}</div>
          <div className="text-sm text-muted-foreground">{t('notifications.unread', 'Unread')}</div>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center">
              <Clock className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div className="text-3xl font-bold text-foreground mb-1">{stats.todayActivity}</div>
          <div className="text-sm text-muted-foreground">{t('notifications.today', 'Today')}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* All Notifications Card */}
          <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
            <div className="px-6 py-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-xl font-bold text-foreground">
                {t('notifications.all', 'All Notifications')}
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                {(filterType !== 'all' || filterRead !== 'all' || page > 1) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setFilterType('all');
                      setFilterRead('all');
                      setPage(1);
                    }}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Reset
                  </Button>
                )}

                <Select
                  value={filterType}
                  onValueChange={(val) => {
                    setFilterType(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[110px] h-8 text-xs">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="danger">Danger</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={filterRead}
                  onValueChange={(val) => {
                    setFilterRead(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[110px] h-8 text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="unread">Unread</SelectItem>
                    <SelectItem value="read">Read</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="p-6">
              {isLoading ? (
                <div className="flex items-center justify-center p-20">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : notifications.length > 0 ? (
                <div className="space-y-4">
                  {notifications.map((notification) => {
                    const Icon = getNotificationIcon(notification.type);
                    const iconColor = getNotificationColor(notification.type);

                    return (
                      <Card
                        key={notification.id}
                        className={cn(
                          'hover:shadow-md transition-all',
                          !notification.isRead && 'border-l-4 border-l-primary'
                        )}
                      >
                        <CardContent>
                          <div className="flex items-start gap-4">
                            <div className={cn('p-2 rounded-lg flex-shrink-0', iconColor)}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <h3
                                    className={cn(
                                      'font-semibold text-foreground',
                                      !notification.isRead && 'font-bold'
                                    )}
                                  >
                                    {notification.title}
                                  </h3>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {notification.message}
                                  </p>
                                  <div className="flex items-center gap-3 mt-2">
                                    <span className="text-xs text-muted-foreground">
                                      {formatDistanceToNow(new Date(notification.createdAt), {
                                        addSuffix: true,
                                      })}
                                    </span>
                                    {!notification.isRead && (
                                      <span className="text-xs font-medium text-primary">
                                        {t('notifications.unread', 'Unread')}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-primary hover:text-primary h-8"
                                    onClick={() =>
                                      notification.isRead
                                        ? markAsUnread(notification.id)
                                        : markAsRead(notification.id)
                                    }
                                  >
                                    {notification.isRead ? (
                                      <>
                                        <Mail className="w-4 h-4 mr-1" />
                                        {t('notifications.setUnread', 'Set Unread')}
                                      </>
                                    ) : (
                                      <>
                                        <Check className="w-4 h-4 mr-1" />
                                        {t('notifications.markRead', 'Mark Read')}
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                    onClick={() => setDeletingId(notification.id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title={t('notifications.noNotifications', 'No notifications')}
                  description={t('notifications.noNotificationsDesc', "You're all caught up!")}
                  icon={Bell}
                  action={null}
                />
              )}
            </div>

            {/* Pagination Controls */}
            {pagination && pagination.pages > 1 && (
              <div className="px-6 py-4 border-t border-border flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Page {pagination.page} of {pagination.pages}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={pagination.page <= 1 || isLoading}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="sr-only">Previous</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                    disabled={pagination.page >= pagination.pages || isLoading}
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span className="sr-only">Next</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-8">
          {/* Notification Preferences Card */}
          <div className="bg-gradient-to-br from-teal-500 to-cyan-400 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                <Settings className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold">
                  {t('notifications.preferences', 'Notification Preferences')}
                </h3>
              </div>
            </div>
            <p className="text-white/80 text-sm mb-6">
              {t(
                'notifications.preferencesDesc',
                'Customize how and when you receive notifications'
              )}
            </p>
            <Button
              variant="secondary"
              className="w-full bg-white/20 backdrop-blur-sm text-white hover:bg-white/30 border-0"
              onClick={() => {
                router.push('/settings#notification-settings');
              }}
            >
              {t('notifications.configureSettings', 'Configure Settings')}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>

      {/* Clear All Confirmation Dialog */}
      {/* Clear All Confirmation Dialog */}
      <ConfirmationDialog
        open={clearDialogOpen}
        onOpenChange={setClearDialogOpen}
        onConfirm={handleClearAll}
        title={t('notifications.clearAllTitle', 'Clear All Notifications')}
        description={t(
          'notifications.clearAllDesc',
          'Are you sure you want to delete all notifications? This action cannot be undone.'
        )}
        variant="destructive"
        confirmText={t('notifications.clearAll', 'Clear All')}
        cancelText={t('actions.cancel', 'Cancel')}
      />

      {/* Delete Single Confirmation Dialog */}
      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDelete}
        title={t('notifications.deleteTitle', 'Delete Notification')}
        description={t(
          'notifications.deleteDesc',
          'Are you sure you want to delete this notification?'
        )}
        variant="destructive"
        confirmText={t('actions.delete', 'Delete')}
        cancelText={t('actions.cancel', 'Cancel')}
      />
    </div>
  );
}
