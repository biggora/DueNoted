import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EntityManager } from '@mikro-orm/core';
import { processReminders } from './reminders';
import { NotifyVia, ReminderEntity } from '@/entities/Reminder.entity';
import { UserEntity } from '@/entities/User.entity';
import { createReminderWebhookPayload, resolveWebhookTargets, sendWebhook } from '@/lib/webhook';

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
  resolveWebhookTargets: vi.fn(() =>
    Promise.resolve([
      {
        enabled: true,
        url: 'https://hooks.example.com/reminders',
        secret: 'secret',
        events: ['reminder'],
      },
    ])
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
    // Re-establish default mock return values cleared by resetAllMocks.
    (sendWebhook as ReturnType<typeof vi.fn>).mockResolvedValue({
      success: true,
      statusCode: 200,
      responseTime: 10,
    });
    (resolveWebhookTargets as ReturnType<typeof vi.fn>).mockResolvedValue([
      {
        enabled: true,
        url: 'https://hooks.example.com/reminders',
        secret: 'secret',
        events: ['reminder'],
      },
    ]);
    (createReminderWebhookPayload as ReturnType<typeof vi.fn>).mockImplementation((data) => ({
      event: 'reminder',
      timestamp: '2026-06-10T10:00:00.000Z',
      data,
    }));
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
    // The legacy webhookUrl is dispatched through sendWebhook with an ad-hoc
    // config so it gets Content-Type headers, a timeout, and status checking.
    expect(sendWebhook).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'reminder' }),
      expect.objectContaining({
        enabled: true,
        url: 'https://legacy.example.com/hook',
        events: ['reminder'],
      })
    );
    expect(resolveWebhookTargets).not.toHaveBeenCalled();
  });

  it('should count a failed direct webhook as an error and not mark it sent', async () => {
    (sendWebhook as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      success: false,
      statusCode: 500,
      error: 'HTTP 500: Internal Server Error',
    });

    const reminder = {
      id: 'reminder-3',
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
        notificationWebhook: undefined,
      } as unknown as UserEntity,
      webhookUrl: 'https://legacy.example.com/hook',
      lastReminderSentAt: undefined,
    } as ReminderEntity;

    findMock.mockResolvedValue([reminder]);

    const stats = await processReminders(mockEm);

    expect(stats.sent).toBe(0);
    expect(stats.errors).toBe(1);
    expect(reminder.lastReminderSentAt).toBeUndefined();
    expect(flushMock).not.toHaveBeenCalled();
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
    expect(resolveWebhookTargets).toHaveBeenCalledWith('reminder', reminder.user);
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

  describe('multiple targets', () => {
    const targets = [
      { enabled: true, url: 'https://one.example.com/hook', events: ['reminder'], name: 'One' },
      { enabled: true, url: 'https://two.example.com/hook', events: ['reminder'], name: 'Two' },
    ];

    const makeReminder = () =>
      ({
        id: 'reminder-multi',
        isActive: true,
        isCompleted: false,
        title: 'Renew insurance',
        dueDate: new Date('2026-06-10T10:00:00Z'),
        notifyVia: NotifyVia.WEBHOOK,
        entityType: 'manual',
        reminderLeadTime: 0,
        user: { name: 'John Doe', email: 'john@example.com' } as UserEntity,
        webhookUrl: undefined,
      }) as ReminderEntity;

    it('sends to every target and is not failed when only one of them fails', async () => {
      (resolveWebhookTargets as ReturnType<typeof vi.fn>).mockResolvedValue(targets);
      (sendWebhook as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ success: false, error: 'HTTP 400: Bad Request' })
        .mockResolvedValueOnce({ success: true, statusCode: 200 });
      findMock.mockResolvedValue([makeReminder()]);

      const stats = await processReminders(mockEm);

      expect(sendWebhook).toHaveBeenCalledTimes(2);
      expect(stats.sent).toBe(1);
      expect(stats.errors).toBe(0);
    });

    it('is failed only when all targets fail', async () => {
      (resolveWebhookTargets as ReturnType<typeof vi.fn>).mockResolvedValue(targets);
      (sendWebhook as ReturnType<typeof vi.fn>).mockResolvedValue({
        success: false,
        error: 'HTTP 500',
      });
      const reminder = makeReminder();
      findMock.mockResolvedValue([reminder]);

      const stats = await processReminders(mockEm);

      expect(sendWebhook).toHaveBeenCalledTimes(2);
      expect(stats.sent).toBe(0);
      expect(stats.errors).toBe(1);
    });
  });
});
