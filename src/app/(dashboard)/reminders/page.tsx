'use client';

import { useState } from 'react';
import { Plus, Search, Filter, Loader2, Bell, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useReminders, Reminder } from '@/hooks/use-reminders';
import { ReminderItem } from '@/components/shared/reminder-item';
import { ReminderForm } from '@/components/forms/reminder-form';
import { EmptyState } from '@/components/shared/empty-state';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useLocale } from '@/providers/locale-provider';

export default function RemindersPage() {
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState<'pending' | 'completed' | 'all'>('pending');
  const { reminders, isLoading, createReminder, updateReminder, deleteReminder, toggleComplete } =
    useReminders({
      completed: activeTab === 'all' ? 'all' : activeTab === 'completed',
    });

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredReminders = reminders.filter((rem) => {
    const matchesSearch =
      rem.title.toLowerCase().includes(search.toLowerCase()) ||
      rem.description?.toLowerCase().includes(search.toLowerCase());
    const matchesPriority = priorityFilter === 'all' || rem.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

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

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('reminders.title', 'Reminders')}</h1>
          <p className="text-muted-foreground">
            {t('reminders.subtitle', 'Keep track of your tasks and upcoming events.')}
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="w-full md:w-auto">
          <Plus size={18} className="mr-2" /> {t('reminders.add', 'Add Reminder')}
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'pending' | 'completed' | 'all')}
          className="w-full sm:w-auto"
        >
          <TabsList className="grid w-full grid-cols-3 sm:w-[300px]">
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <Clock size={14} /> {t('reminders.activeTab', 'Active')}
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex items-center gap-2">
              <CheckCircle2 size={14} /> {t('reminders.doneTab', 'Done')}
            </TabsTrigger>
            <TabsTrigger value="all">{t('reminders.allTab', 'All')}</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              size={16}
            />
            <Input
              placeholder={t('actions.search', 'Search...')}
              className="pl-9 h-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9">
                <Filter size={16} className="mr-2" />
                {t('reminders.priority', 'Priority')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>
                {t('reminders.filterPriority', 'Filter Priority')}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={priorityFilter === 'all'}
                onCheckedChange={() => setPriorityFilter('all')}
              >
                {t('reminders.allPriorities', 'All Priorities')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={priorityFilter === 'low'}
                onCheckedChange={() => setPriorityFilter('low')}
              >
                {t('reminders.priorities.low', 'Low')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={priorityFilter === 'medium'}
                onCheckedChange={() => setPriorityFilter('medium')}
              >
                {t('reminders.priorities.medium', 'Medium')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={priorityFilter === 'high'}
                onCheckedChange={() => setPriorityFilter('high')}
              >
                {t('reminders.priorities.high', 'High')}
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {isLoading && reminders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">{t('reminders.loading', 'Loading reminders...')}</p>
        </div>
      ) : filteredReminders.length > 0 ? (
        <div className="space-y-3">
          {filteredReminders.map((rem) => (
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
          icon={search || priorityFilter !== 'all' ? Filter : Bell}
          title={
            search || priorityFilter !== 'all'
              ? t('reminders.noFound', 'No reminders found')
              : t('reminders.caughtUp', 'All caught up!')
          }
          description={
            search || priorityFilter !== 'all'
              ? t('reminders.adjustFilters', 'Try adjusting your filters to find the reminder.')
              : activeTab === 'pending'
                ? t(
                    'reminders.noActive',
                    "You don't have any active reminders. Great job staying on top of things!"
                  )
                : t('reminders.noCompleted', 'No completed reminders yet.')
          }
          action={
            activeTab === 'pending' && !search && priorityFilter === 'all' ? (
              <Button onClick={handleOpenCreate}>
                {t('reminders.addLowercase', 'Add a reminder')}
              </Button>
            ) : undefined
          }
        />
      )}

      {/* Modals */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingReminder
                ? t('reminders.edit', 'Edit Reminder')
                : t('reminders.addNew', 'Add New Reminder')}
            </DialogTitle>
          </DialogHeader>
          <ReminderForm
            initialValues={editingReminder}
            onSubmit={handleSubmit}
            onCancel={() => setIsFormOpen(false)}
            isLoading={isLoading}
          />
        </DialogContent>
      </Dialog>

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
