'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface Reminder {
  id?: string;
  daysBefore: number;
  notifyVia: 'app' | 'email' | 'webhook';
  isEnabled: boolean;
}

interface ReminderSettingsProps {
  entityType: 'subscription' | 'document';
  entityId?: string;
  existingReminders?: Reminder[];
  onSave?: (reminders: Reminder[]) => Promise<void>;
}

const defaultReminders: Reminder[] = [
  { daysBefore: 30, notifyVia: 'app', isEnabled: true },
  { daysBefore: 7, notifyVia: 'app', isEnabled: true },
  { daysBefore: 1, notifyVia: 'app', isEnabled: true },
];

export function ReminderSettings({ existingReminders = [], onSave }: ReminderSettingsProps) {
  const [reminders, setReminders] = useState<Reminder[]>(
    existingReminders.length > 0 ? existingReminders : defaultReminders
  );
  const [isSaving, setIsSaving] = useState(false);

  const addReminder = () => {
    setReminders([...reminders, { daysBefore: 7, notifyVia: 'app', isEnabled: true }]);
  };

  const removeReminder = (index: number) => {
    setReminders(reminders.filter((_, i) => i !== index));
  };

  const updateReminder = (
    index: number,
    field: keyof Reminder,
    value: number | string | boolean
  ) => {
    const updated = [...reminders];
    updated[index] = { ...updated[index], [field]: value };
    setReminders(updated);
  };

  const handleSave = async () => {
    if (!onSave) return;

    setIsSaving(true);
    try {
      await onSave(reminders);
      toast.success('Настройки напоминаний сохранены');
    } catch {
      toast.error('Не удалось сохранить настройки');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Напоминания</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {reminders.map((reminder, index) => (
          <div key={index} className="flex items-end gap-3 p-3 rounded-lg border bg-muted/30">
            <div className="flex-1 grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor={`days-${index}`}>Дней до события</Label>
                <Input
                  id={`days-${index}`}
                  type="number"
                  min="1"
                  value={reminder.daysBefore}
                  onChange={(e) => updateReminder(index, 'daysBefore', parseInt(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`notify-${index}`}>Способ уведомления</Label>
                <Select
                  value={reminder.notifyVia}
                  onValueChange={(value) => updateReminder(index, 'notifyVia', value)}
                >
                  <SelectTrigger id={`notify-${index}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="app">В приложении</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="webhook">Webhook</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`enabled-${index}`}>Активно</Label>
                <div className="flex items-center h-10">
                  <Switch
                    id={`enabled-${index}`}
                    checked={reminder.isEnabled}
                    onCheckedChange={(value: boolean) => updateReminder(index, 'isEnabled', value)}
                  />
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => removeReminder(index)}
              className="flex-shrink-0"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={addReminder} className="flex-1">
            <Plus className="h-4 w-4 mr-2" />
            Добавить напоминание
          </Button>
          {onSave && (
            <Button onClick={handleSave} disabled={isSaving} className="flex-1">
              {isSaving ? 'Сохранение...' : 'Сохранить'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
