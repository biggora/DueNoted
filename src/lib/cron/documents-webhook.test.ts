import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EntityManager } from '@mikro-orm/core';
import { processDocuments } from './documents';
import { DocumentEntity } from '@/entities/Document.entity';
import { UserEntity } from '@/entities/User.entity';
import { createDocumentWebhookPayload, resolveWebhookTargets, sendWebhook } from '@/lib/webhook';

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

vi.mock('@/lib/webhook', () => ({
  sendWebhook: vi.fn(() => Promise.resolve({ success: true, statusCode: 200, responseTime: 10 })),
  resolveWebhookTargets: vi.fn(() =>
    Promise.resolve([
      {
        enabled: true,
        url: 'https://hooks.example.com/documents',
        secret: 'secret',
        events: ['document'],
      },
    ])
  ),
  createDocumentWebhookPayload: vi.fn((data) => ({
    event: 'document',
    timestamp: '2026-06-10T10:00:00.000Z',
    data,
  })),
}));

describe('processDocuments webhook delivery', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-10T10:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should send document expiring payloads through the resolved personal/global webhook config', async () => {
    const expiryDate = new Date('2026-06-12T10:00:00Z');
    const user = {
      name: 'John Doe',
      email: 'john@example.com',
      locale: 'en',
      notificationWebhook: {
        enabled: true,
        url: 'https://user.example.com/hook',
        events: ['document'],
      },
    } as UserEntity;

    const document = {
      id: 'doc-webhook',
      name: 'Passport',
      type: 'passport',
      isActive: true,
      expiryDate,
      reminderLeadTime: '1w',
      lastReminderSentAt: null,
      user,
    } as unknown as DocumentEntity;

    findMock.mockResolvedValue([document]);

    const stats = await processDocuments(mockEm);

    expect(stats.sent).toBe(1);
    expect(resolveWebhookTargets).toHaveBeenCalledWith('document', user);
    expect(createDocumentWebhookPayload).toHaveBeenCalledWith({
      action: 'expiring',
      documentId: 'doc-webhook',
      name: 'Passport',
      type: 'passport',
      expiryDate,
      daysUntil: 2,
    });
    expect(sendWebhook).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'document',
        data: expect.objectContaining({
          action: 'expiring',
          documentId: 'doc-webhook',
        }),
      }),
      expect.objectContaining({
        url: 'https://hooks.example.com/documents',
      })
    );
  });

  it('should send daily document reminders again on a new day inside the expiry window', async () => {
    const user = {
      name: 'John Doe',
      email: 'john@example.com',
      locale: 'en',
    } as UserEntity;

    const document = {
      id: 'doc-daily-repeat',
      name: 'Passport',
      type: 'passport',
      isActive: true,
      expiryDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: '1w',
      reminderRepeat: 'daily',
      lastReminderSentAt: new Date('2026-06-09T10:00:00Z'),
      user,
    } as unknown as DocumentEntity;

    findMock.mockResolvedValue([document]);

    const stats = await processDocuments(mockEm);

    expect(stats.sent).toBe(1);
    expect(document.lastReminderSentAt).toEqual(new Date('2026-06-10T10:00:00Z'));
  });

  it('should let document repeat override the user default repeat', async () => {
    const user = {
      name: 'John Doe',
      email: 'john@example.com',
      locale: 'en',
      defaultDocumentReminder: { leadTime: '1w', repeat: 'daily' },
    } as UserEntity;

    const document = {
      id: 'doc-repeat-item',
      name: 'Passport',
      type: 'passport',
      isActive: true,
      expiryDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: '1w',
      reminderRepeat: 'none',
      lastReminderSentAt: new Date('2026-06-09T10:00:00Z'),
      user,
    } as unknown as DocumentEntity;

    findMock.mockResolvedValue([document]);

    const stats = await processDocuments(mockEm);

    expect(stats.sent).toBe(0);
    expect(persistMock).not.toHaveBeenCalled();
  });

  it('should use user default document repeat when item repeat is missing', async () => {
    vi.setSystemTime(new Date('2026-06-15T10:00:00Z'));

    const user = {
      name: 'John Doe',
      email: 'john@example.com',
      locale: 'en',
      defaultDocumentReminder: { leadTime: '1w', repeat: 'weekly' },
    } as UserEntity;

    const document = {
      id: 'doc-repeat-default',
      name: 'Passport',
      type: 'passport',
      isActive: true,
      expiryDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: '1w',
      lastReminderSentAt: new Date('2026-06-08T10:00:00Z'),
      user,
    } as unknown as DocumentEntity;

    findMock.mockResolvedValue([document]);

    const stats = await processDocuments(mockEm);

    expect(stats.sent).toBe(1);
  });

  it('should send monthly document reminders again in a new month inside a long expiry window', async () => {
    vi.setSystemTime(new Date('2026-07-01T10:00:00Z'));

    const user = {
      name: 'John Doe',
      email: 'john@example.com',
      locale: 'en',
    } as UserEntity;

    const document = {
      id: 'doc-monthly-repeat',
      name: 'Passport',
      type: 'passport',
      isActive: true,
      expiryDate: new Date('2026-07-15T10:00:00Z'),
      reminderLeadTime: '2m',
      reminderRepeat: 'monthly',
      lastReminderSentAt: new Date('2026-06-20T10:00:00Z'),
      user,
    } as unknown as DocumentEntity;

    findMock.mockResolvedValue([document]);

    const stats = await processDocuments(mockEm);

    expect(stats.sent).toBe(1);
  });

  it('should send one overdue document catch-up only when no current-window send exists', async () => {
    vi.setSystemTime(new Date('2026-06-16T10:00:00Z'));

    const user = {
      name: 'John Doe',
      email: 'john@example.com',
      locale: 'en',
    } as UserEntity;

    const document = {
      id: 'doc-overdue-catch-up',
      name: 'Passport',
      type: 'passport',
      isActive: true,
      expiryDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: '1w',
      reminderRepeat: 'daily',
      lastReminderSentAt: new Date('2026-06-01T10:00:00Z'),
      user,
    } as unknown as DocumentEntity;

    findMock.mockResolvedValue([document]);

    const stats = await processDocuments(mockEm);

    expect(stats.sent).toBe(1);
  });

  it('should treat cross-domain document repeat values as none', async () => {
    const user = {
      name: 'John Doe',
      email: 'john@example.com',
      locale: 'en',
    } as UserEntity;

    user.defaultDocumentReminder = { leadTime: '1w', repeat: 'daily' };

    const document = {
      id: 'doc-invalid-repeat',
      name: 'Passport',
      type: 'passport',
      isActive: true,
      expiryDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: '1w',
      reminderRepeat: 'once_daily',
      lastReminderSentAt: new Date('2026-06-09T10:00:00Z'),
      user,
    } as unknown as DocumentEntity;

    findMock.mockResolvedValue([document]);

    const stats = await processDocuments(mockEm);

    expect(stats.sent).toBe(0);
    expect(persistMock).not.toHaveBeenCalled();
  });

  describe('multiple targets', () => {
    const targets = [
      { enabled: true, url: 'https://one.example.com/hook', events: ['document'], name: 'One' },
      { enabled: true, url: 'https://two.example.com/hook', events: ['document'], name: 'Two' },
    ];

    const makeDocument = () =>
      ({
        id: 'doc-multi',
        name: 'Passport',
        type: 'passport',
        isActive: true,
        expiryDate: new Date('2026-06-12T10:00:00Z'),
        reminderLeadTime: '1w',
        lastReminderSentAt: null,
        user: { name: 'John Doe', email: 'john@example.com', locale: 'en' } as UserEntity,
      }) as unknown as DocumentEntity;

    it('sends to every target and is not failed when only one of them fails', async () => {
      (resolveWebhookTargets as ReturnType<typeof vi.fn>).mockResolvedValue(targets);
      (sendWebhook as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ success: false, error: 'HTTP 400: Bad Request' })
        .mockResolvedValueOnce({ success: true, statusCode: 200 });
      (createDocumentWebhookPayload as ReturnType<typeof vi.fn>).mockReturnValue({
        event: 'document',
        timestamp: '2026-06-10T10:00:00.000Z',
        data: {},
      });
      findMock.mockResolvedValue([makeDocument()]);

      const stats = await processDocuments(mockEm);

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
      (createDocumentWebhookPayload as ReturnType<typeof vi.fn>).mockReturnValue({
        event: 'document',
        timestamp: '2026-06-10T10:00:00.000Z',
        data: {},
      });
      findMock.mockResolvedValue([makeDocument()]);

      const stats = await processDocuments(mockEm);

      expect(sendWebhook).toHaveBeenCalledTimes(2);
      expect(stats.sent).toBe(0);
      expect(stats.errors).toBe(1);
    });
  });
});
