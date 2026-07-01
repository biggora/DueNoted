import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EntityManager } from '@mikro-orm/core';
import { processReminders } from './reminders';
import { NotifyVia, ReminderEntity } from '@/entities/Reminder.entity';
import { UserEntity } from '@/entities/User.entity';
import { createReminderWebhookPayload, resolveWebhookConfig, sendWebhook } from '@/lib/webhook';

const persistMock = vi.fn();
const flushMock = vi.fn();
const createMock = vi.fn();
const findMock = vi.fn();

const mockEm = {
  find: findMock,
  create: createMock,
  persist: persistMock,
  flush: flushMock,
} as unknown as EntityManager;

vi.mock('@/lib/email', () => ({
  sendEmail: vi.fn(),
  isEmailConfiguredAsync: vi.fn(() => Promise.resolve(false)),
}));

vi.mock('@/lib/apprise', () => ({
  sendAppriseNotification: vi.fn(() => Promise.resolve({ success: true })),
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    error: vi.fn(),
  },
}));

vi.mock('@/lib/webhook', () => ({
  sendWebhook: vi.fn(() => Promise.resolve({ success: true, statusCode: 200, responseTime: 10 })),
  resolveWebhookConfig: vi.fn(() =>
    Promise.resolve({
      enabled: true,
      url: 'https://hooks.example.com/reminders',
      secret: 'secret',
      events: ['reminder'],
    })
  ),
  createReminderWebhookPayload: vi.fn((data) => ({
    event: 'reminder',
    timestamp: '2026-06-10T10:00:00.000Z',
    data,
  })),
}));

describe('processReminders webhook delivery', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-10T10:00:00Z'));
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
      } as Response)
    ) as typeof fetch;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should keep reminder.webhookUrl as the highest-priority target', async () => {
    const reminder = {
      id: 'reminder-1',
      isActive: true,
      isCompleted: false,
      title: 'Pay invoice',
      dueDate: new Date('2026-06-10T10:00:00Z'),
      notifyVia: NotifyVia.WEBHOOK,
      entityType: 'manual',
      reminderLeadTime: 0,
      user: {
        name: 'John Doe',
        email: 'john@example.com',
        notificationWebhook: {
          enabled: true,
          url: 'https://user.example.com/hook',
          events: ['reminder'],
        },
      } as UserEntity,
      webhookUrl: 'https://legacy.example.com/hook',
    } as ReminderEntity;

    findMock.mockResolvedValue([reminder]);

    const stats = await processReminders(mockEm);

    expect(stats.sent).toBe(1);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://legacy.example.com/hook',
      expect.objectContaining({
        method: 'POST',
      })
    );
    expect(resolveWebhookConfig).not.toHaveBeenCalled();
    expect(sendWebhook).not.toHaveBeenCalled();
  });

  it('should send reminder payloads through the resolved personal/global webhook config', async () => {
    const reminder = {
      id: 'reminder-2',
      isActive: true,
      isCompleted: false,
      title: 'Renew insurance',
      dueDate: new Date('2026-06-10T10:00:00Z'),
      notifyVia: NotifyVia.WEBHOOK,
      entityType: 'manual',
      reminderLeadTime: 0,
      user: {
        name: 'John Doe',
        email: 'john@example.com',
        notificationWebhook: {
          enabled: true,
          url: 'https://user.example.com/hook',
          events: ['reminder'],
        },
      } as UserEntity,
      webhookUrl: undefined,
    } as ReminderEntity;

    findMock.mockResolvedValue([reminder]);

    const stats = await processReminders(mockEm);

    expect(stats.sent).toBe(1);
    expect(resolveWebhookConfig).toHaveBeenCalledWith(
      'reminder',
      reminder.user.notificationWebhook
    );
    expect(createReminderWebhookPayload).toHaveBeenCalledWith({
      title: 'Upcoming Reminder',
      message: 'Renew insurance is due in 0 day(s)',
      targetDate: reminder.dueDate,
      daysUntil: 0,
      entityType: 'manual',
      entityName: 'Renew insurance',
    });
    expect(sendWebhook).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'reminder',
      }),
      expect.objectContaining({
        url: 'https://hooks.example.com/reminders',
      })
    );
  });
});
