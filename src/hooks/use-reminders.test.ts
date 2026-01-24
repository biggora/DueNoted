/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useReminders } from './use-reminders';
import { useReminderStore } from '@/store/use-reminder-store';

// Mock the store
vi.mock('@/store/use-reminder-store', () => ({
  useReminderStore: vi.fn((selector) => {
    const mockState = {
      reminders: [{ id: '1', title: 'Test Reminder', completed: false, dueDate: new Date() }],
      isLoading: false,
      pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      fetchReminders: vi.fn(),
      createReminder: vi.fn(),
      updateReminder: vi.fn(),
      deleteReminder: vi.fn(),
      toggleComplete: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useReminders', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return reminders from store', () => {
    const { result } = renderHook(() => useReminders());

    expect(result.current.reminders).toEqual([
      { id: '1', title: 'Test Reminder', completed: false, dueDate: expect.any(Date) },
    ]);
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useReminders());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return total from pagination', () => {
    const { result } = renderHook(() => useReminders());

    expect(result.current.total).toBe(1);
  });

  it('should provide refresh function', () => {
    const { result } = renderHook(() => useReminders());

    expect(result.current.refresh).toBeDefined();
    expect(typeof result.current.refresh).toBe('function');
  });

  it('should provide createReminder function', () => {
    const { result } = renderHook(() => useReminders());

    expect(result.current.createReminder).toBeDefined();
    expect(typeof result.current.createReminder).toBe('function');
  });

  it('should provide updateReminder function', () => {
    const { result } = renderHook(() => useReminders());

    expect(result.current.updateReminder).toBeDefined();
    expect(typeof result.current.updateReminder).toBe('function');
  });

  it('should provide deleteReminder function', () => {
    const { result } = renderHook(() => useReminders());

    expect(result.current.deleteReminder).toBeDefined();
    expect(typeof result.current.deleteReminder).toBe('function');
  });

  it('should provide toggleComplete function', () => {
    const { result } = renderHook(() => useReminders());

    expect(result.current.toggleComplete).toBeDefined();
    expect(typeof result.current.toggleComplete).toBe('function');
  });

  it('should pass completed filter to fetchReminders', () => {
    const mockFetchReminders = vi.fn();
    (
      useReminderStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          reminders: [],
          isLoading: false,
          pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
          fetchReminders: mockFetchReminders,
          createReminder: vi.fn(),
          updateReminder: vi.fn(),
          deleteReminder: vi.fn(),
          toggleComplete: vi.fn(),
        });
      }
    });

    renderHook(() => useReminders({ completed: false, limit: 5 }));

    // Verify fetchReminders was called during initial effect
    expect(mockFetchReminders).toHaveBeenCalledWith({ completed: false, limit: 5 });
  });

  it('should call fetchReminders when refresh is invoked', () => {
    const mockFetchReminders = vi.fn();
    (
      useReminderStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          reminders: [],
          isLoading: false,
          pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
          fetchReminders: mockFetchReminders,
          createReminder: vi.fn(),
          updateReminder: vi.fn(),
          deleteReminder: vi.fn(),
          toggleComplete: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useReminders({ completed: true }));
    result.current.refresh();

    expect(mockFetchReminders).toHaveBeenCalledWith({ completed: true, limit: undefined });
  });
});
