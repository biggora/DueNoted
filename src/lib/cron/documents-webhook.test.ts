import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EntityManager } from '@mikro-orm/core';
import { processDocuments } from './documents';
import { DocumentEntity } from '@/entities/Document.entity';
import { UserEntity } from '@/entities/User.entity';
import { createDocumentWebhookPayload, resolveWebhookConfig, sendWebhook } from '@/lib/webhook';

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
  resolveWebhookConfig: vi.fn(() =>
    Promise.resolve({
      enabled: true,
      url: 'https://hooks.example.com/documents',
      secret: 'secret',
      events: ['document'],
    })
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
    expect(resolveWebhookConfig).toHaveBeenCalledWith('document', user.notificationWebhook);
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
});
