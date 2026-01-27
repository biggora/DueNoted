'use client';

import { useState } from 'react';
import {
  Plus,
  Loader2,
  Bell,
  CheckCircle2,
  Clock,
  List,
  CalendarDays,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useReminders, Reminder } from '@/hooks/use-reminders';
import { useKeyShortcut } from '@/hooks/use-keyboard-shortcut';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { ReminderItem } from '@/components/shared/reminder-item';
import { ReminderCalendar } from '@/components/shared/reminder-calendar';
import { ReminderForm } from '@/components/forms/reminder-form';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { PageHeader } from '@/components/shared/page-header';
import { FormModal } from '@/components/shared/form-modal';
import { useLocale } from '@/providers/locale-provider';
import { EmptyState } from '@/components/shared/empty-state';
import ContentBlock from '@/components/ui/content-block';

type ViewMode = 'list' | 'calendar';

export default function RemindersPage() {
  const { t } = useLocale();
  useDocumentTitle(t('reminders.title'));
  const [activeTab, setActiveTab] = useState<'pending' | 'completed' | 'all'>('pending');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const { reminders, isLoading, createReminder, updateReminder, deleteReminder, toggleComplete } =
    useReminders({
      completed: activeTab === 'all' ? 'all' : activeTab === 'completed',
    });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleOpenCreate = () => {
    setEditingReminder(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (rem: Reminder) => {
    setEditingReminder(rem);
    setIsFormOpen(true);
  };

  const handleSubmit = async (values: Partial<Reminder>) => {
    if (editingReminder) {
      const success = await updateReminder(editingReminder.id, values);
      if (success) setIsFormOpen(false);
    } else {
      const success = await createReminder(values);
      if (success) setIsFormOpen(false);
    }
  };

  // Keyboard shortcuts
  useKeyShortcut('n', { ctrlOrMeta: true }, () => {
    handleOpenCreate();
  });

  useKeyShortcut('v', { ctrlOrMeta: true }, () => {
    setViewMode((prev) => (prev === 'list' ? 'calendar' : 'list'));
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('reminders.title', 'Reminders')}
        description={t('reminders.subtitle', 'Keep track of your tasks and upcoming events.')}
      >
        <Button onClick={handleOpenCreate}>
          <Plus className="mr-2 h-4 w-4" /> {t('reminders.add', 'Add Reminder')}
        </Button>
      </PageHeader>

      <ContentBlock
        icon={<Calendar className="h-4 w-4" />}
        title={t('reminders.reminders', 'Reminders List')}
        headerRight={
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as 'pending' | 'completed' | 'all')}
              className="w-full sm:w-auto"
            >
              <TabsList className="flex flex-wrap h-auto min-h-10 w-full sm:w-auto gap-1 p-1">
                <TabsTrigger
                  value="pending"
                  className="flex-1 sm:flex-initial flex items-center gap-2 px-4"
                >
                  <Clock className="h-4 w-4" /> {t('reminders.activeTab', 'Active')}
                </TabsTrigger>
                <TabsTrigger
                  value="completed"
                  className="flex-1 sm:flex-initial flex items-center gap-2 px-4"
                >
                  <CheckCircle2 className="h-4 w-4" /> {t('reminders.doneTab', 'Done')}
                </TabsTrigger>
                <TabsTrigger value="all" className="flex-1 sm:flex-initial px-4">
                  {t('reminders.allTab', 'All')}
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
              <button
                onClick={() => setViewMode('list')}
                className="rounded-md p-1.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                title={t('reminders.viewList', 'List View')}
                aria-label={t('reminders.viewList', 'List View')}
                aria-pressed={viewMode === 'list'}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className="rounded-md p-1.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                title={t('reminders.viewCalendar', 'Calendar View')}
                aria-label={t('reminders.viewCalendar', 'Calendar View')}
                aria-pressed={viewMode === 'calendar'}
              >
                <CalendarDays className="h-4 w-4" />
              </button>
            </div>
          </div>
        }
      >
        {isLoading && reminders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-muted-foreground">
              {t('reminders.loading', 'Loading reminders...')}
            </p>
          </div>
        ) : viewMode === 'calendar' ? (
          <ReminderCalendar
            reminders={reminders}
            onToggle={toggleComplete}
            onEdit={handleOpenEdit}
            onDelete={setDeletingId}
          />
        ) : reminders.length > 0 ? (
          <div className="space-y-3">
            {reminders.map((rem) => (
              <ReminderItem
                key={rem.id}
                reminder={rem}
                onToggle={toggleComplete}
                onEdit={handleOpenEdit}
                onDelete={setDeletingId}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={
              activeTab === 'pending'
                ? t('reminders.caughtUp', 'All caught up!')
                : t('reminders.noCompleted', 'No completed reminders yet.')
            }
            description={
              activeTab === 'pending'
                ? t(
                    'reminders.noActive',
                    "You don't have any active reminders. Great job staying on top of things!"
                  )
                : t('reminders.noCompletedDesc', 'Complete some reminders to see them here.')
            }
            icon={Bell}
            action={
              activeTab === 'pending' && (
                <Button onClick={handleOpenCreate}>
                  {t('reminders.addLowercase', 'Add a reminder')}
                </Button>
              )
            }
          />
        )}
      </ContentBlock>

      <FormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        title={
          editingReminder
            ? t('reminders.edit', 'Edit Reminder')
            : t('reminders.addNew', 'Add New Reminder')
        }
        maxWidth="md"
      >
        <ReminderForm
          initialValues={editingReminder}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
          isLoading={isLoading}
        />
      </FormModal>

      <ConfirmationDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={async () => {
          if (deletingId) {
            const success = await deleteReminder(deletingId);
            if (success) setDeletingId(null);
          }
        }}
        title={t('reminders.delete', 'Delete Reminder')}
        description={t(
          'reminders.deleteConfirm',
          'Are you sure you want to delete this reminder? This action cannot be undone.'
        )}
      />
    </div>
  );
}
