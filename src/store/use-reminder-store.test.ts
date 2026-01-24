import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useReminderStore } from './use-reminder-store';
import { toast } from 'sonner';
import { Reminder } from '@/types';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useReminderStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useReminderStore.setState({
      reminders: [],
      isLoading: false,
      pagination: {
        total: 0,
        limit: 100,
      },
      filters: {},
    });
  });

  it('should have initial state', () => {
    const state = useReminderStore.getState();
    expect(state.reminders).toEqual([]);
    expect(state.isLoading).toBe(false);
  });

  it('should fetch reminders successfully', async () => {
    const mockReminders = [{ id: '1', title: 'Buy milk' }] as Reminder[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockReminders, pagination: { total: 1 } }),
    });

    await useReminderStore.getState().fetchReminders({ limit: 10 });

    expect(useReminderStore.getState().reminders).toEqual(mockReminders);
    expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('limit=10'));
  });

  it('should create reminder and refetch', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { id: 'new' }, pagination: { total: 1 } }),
    });

    const result = (await useReminderStore
      .getState()
      .createReminder({ title: 'New task' })) as Reminder;

    expect(result.id).toBe('new');
    expect(toast.success).toHaveBeenCalledWith('Reminder added');
    expect(mockFetch).toHaveBeenCalledTimes(2); // create + refetch
  });

  it('should toggle complete status', async () => {
    const mockReminder = { id: '1', title: 'Task 1', isCompleted: false } as Reminder;
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { ...mockReminder, isCompleted: true },
        pagination: { total: 1 },
      }),
    });

    await useReminderStore.getState().toggleComplete('1', false);

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/reminders/1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ isCompleted: true }),
      })
    );
    expect(toast.success).toHaveBeenCalledWith('Marked as completed');
  });
});
