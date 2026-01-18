import { describe, it, expect, vi, beforeEach } from 'vitest';
import { shouldSendReminder, getTargetDate, createReminderNotification } from './reminder-checker';
import { Reminder } from '@/entities/Reminder';
import { Subscription } from '@/entities/Subscription';
import { Document } from '@/entities/Document';
import { addDays, subDays } from 'date-fns';
import { EntityManager } from '@mikro-orm/sqlite';

type MockedEntityManager = {
  findOne: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  persistAndFlush: ReturnType<typeof vi.fn>;
  find?: ReturnType<typeof vi.fn>;
  remove?: ReturnType<typeof vi.fn>;
  flush?: ReturnType<typeof vi.fn>;
};

describe('reminder-checker', () => {
  describe('shouldSendReminder', () => {
    it('should return false if reminder is disabled', () => {
      const reminder = { isEnabled: false } as unknown as Reminder;
      expect(shouldSendReminder(reminder, new Date())).toBe(false);
    });

    it('should return false if reminder was already sent today', () => {
      const reminder = {
        isEnabled: true,
        lastSentAt: new Date(),
      } as unknown as Reminder;
      expect(shouldSendReminder(reminder, new Date())).toBe(false);
    });

    it('should return true if daysBefore matches daysUntil', () => {
      const targetDate = addDays(new Date(), 5);
      const reminder = {
        isEnabled: true,
        daysBefore: 5,
        lastSentAt: subDays(new Date(), 2),
      } as unknown as Reminder;
      expect(shouldSendReminder(reminder, targetDate)).toBe(true);
    });

    it('should return true for manual reminders due today', () => {
      const today = new Date();
      const reminder = {
        isEnabled: true,
        daysBefore: null,
        lastSentAt: null,
      } as unknown as Reminder;
      expect(shouldSendReminder(reminder, today)).toBe(true);
    });
  });

  describe('getTargetDate', () => {
    const mockEM = {
      findOne: vi.fn(),
    } as MockedEntityManager;

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should return subscription nextBillingDate', async () => {
      const date = new Date();
      vi.mocked(mockEM.findOne).mockResolvedValue({ nextBillingDate: date });
      const result = await getTargetDate(mockEM as unknown as EntityManager, 'subscription', 'id1');
      expect(result).toBe(date);
      expect(mockEM.findOne).toHaveBeenCalledWith(Subscription, { id: 'id1' });
    });

    it('should return document expiryDate', async () => {
      const date = new Date();
      vi.mocked(mockEM.findOne).mockResolvedValue({ expiryDate: date });
      const result = await getTargetDate(mockEM as unknown as EntityManager, 'document', 'id2');
      expect(result).toBe(date);
      expect(mockEM.findOne).toHaveBeenCalledWith(Document, { id: 'id2' });
    });
  });

  describe('createReminderNotification', () => {
    const mockEM = {
      create: vi.fn().mockImplementation((_entity: unknown, data: unknown) => data),
      persistAndFlush: vi.fn().mockResolvedValue(undefined),
    } as MockedEntityManager;

    it('should create a danger notification if due today', async () => {
      const reminder = { title: 'Test', user: 'u1' } as unknown as Reminder;
      const targetDate = new Date();

      await createReminderNotification(mockEM as unknown as EntityManager, reminder, targetDate);

      expect(mockEM.create).toHaveBeenCalled();
      const callData = vi.mocked(mockEM.create).mock.calls[0][1];
      expect(callData.type).toBe('danger');
      expect(callData.title).toBe('Due Today');
    });
  });
});
