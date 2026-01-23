import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { shouldSendReminder } from './reminders';
import { ReminderEntity, NotifyVia } from '@/entities/Reminder.entity';
import { ReminderRepeats } from '@/config';
import { subDays } from 'date-fns';

describe('shouldSendReminder', () => {
  let mockReminder: Partial<ReminderEntity>;

  beforeEach(() => {
    vi.useFakeTimers();
    mockReminder = {
      isActive: true,
      reminderLeadTime: 0, // 0 days lead time
      lastReminderSentAt: undefined,
      dueDate: new Date(),
      notifyVia: NotifyVia.EMAIL,
    };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('General Checks', () => {
    it('should return false if reminder is not active', () => {
      mockReminder.isActive = false;
      expect(shouldSendReminder(mockReminder as ReminderEntity, new Date(), new Date())).toBe(
        false
      );
    });

    it('should return false if past due', () => {
      const now = new Date('2024-01-01T10:00:00');
      const pastDueDate = subDays(now, 2);
      expect(shouldSendReminder(mockReminder as ReminderEntity, pastDueDate, now)).toBe(false);
    });
  });

  describe('DAILY Repeat Strategy', () => {
    it('should send if never sent before (lastReminderSentAt is undefined)', () => {
      mockReminder.reminderRepeat = ReminderRepeats.DAILY;
      const now = new Date('2024-01-01T10:00:00');
      const dueDate = new Date('2024-01-01T10:00:00');

      expect(shouldSendReminder(mockReminder as ReminderEntity, dueDate, now)).toBe(true);
    });

    it('should NOT send if sent today', () => {
      mockReminder.reminderRepeat = ReminderRepeats.DAILY;
      const now = new Date('2024-01-01T15:00:00');
      const lastSent = new Date('2024-01-01T09:00:00'); // Sent same day
      mockReminder.lastReminderSentAt = lastSent;

      expect(shouldSendReminder(mockReminder as ReminderEntity, now, now)).toBe(false);
    });

    it('should send if sent yesterday (Calendar Day logic)', () => {
      mockReminder.reminderRepeat = ReminderRepeats.DAILY;
      const now = new Date('2024-01-02T01:00:00'); // 1 AM today
      const lastSent = new Date('2024-01-01T23:00:00'); // 11 PM yesterday (only 2 hours ago)
      mockReminder.lastReminderSentAt = lastSent;

      // This confirms we fixed the drift: even though only 2 hours passed, it's a new day, so we send.
      expect(shouldSendReminder(mockReminder as ReminderEntity, now, now)).toBe(true);
    });
  });

  describe('TWICE_DAILY Repeat Strategy', () => {
    // AM Window: 00:00 - 11:59
    // PM Window: 12:00 - 23:59

    it('should send first time', () => {
      mockReminder.reminderRepeat = ReminderRepeats.TWICE_DAILY;
      const now = new Date();
      expect(shouldSendReminder(mockReminder as ReminderEntity, now, now)).toBe(true);
    });

    it('should send PM if last sent was AM (Same Day)', () => {
      mockReminder.reminderRepeat = ReminderRepeats.TWICE_DAILY;
      const now = new Date('2024-01-01T14:00:00'); // 2 PM
      const lastSent = new Date('2024-01-01T09:00:00'); // 9 AM
      mockReminder.lastReminderSentAt = lastSent;

      expect(shouldSendReminder(mockReminder as ReminderEntity, now, now)).toBe(true);
    });

    it('should NOT send PM if last sent was PM (Same Day)', () => {
      mockReminder.reminderRepeat = ReminderRepeats.TWICE_DAILY;
      const now = new Date('2024-01-01T16:00:00'); // 4 PM
      const lastSent = new Date('2024-01-01T13:00:00'); // 1 PM
      mockReminder.lastReminderSentAt = lastSent;

      expect(shouldSendReminder(mockReminder as ReminderEntity, now, now)).toBe(false);
    });

    it('should NOT send AM if last sent was AM (Same Day)', () => {
      mockReminder.reminderRepeat = ReminderRepeats.TWICE_DAILY;
      const now = new Date('2024-01-01T11:00:00'); // 11 AM
      const lastSent = new Date('2024-01-01T08:00:00'); // 8 AM
      mockReminder.lastReminderSentAt = lastSent;

      expect(shouldSendReminder(mockReminder as ReminderEntity, now, now)).toBe(false);
    });

    it('should send AM if last sent was PM Yesterday', () => {
      mockReminder.reminderRepeat = ReminderRepeats.TWICE_DAILY;
      const now = new Date('2024-01-02T08:00:00'); // 8 AM Today
      const lastSent = new Date('2024-01-01T20:00:00'); // 8 PM Yesterday
      mockReminder.lastReminderSentAt = lastSent;

      expect(shouldSendReminder(mockReminder as ReminderEntity, now, now)).toBe(true);
    });
  });
});
