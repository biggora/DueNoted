import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { processSubscriptions } from './subscriptions';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { UserEntity } from '@/entities/User.entity';
import { EntityManager } from '@mikro-orm/core';
import {
  createSubscriptionWebhookPayload,
  resolveWebhookTargets,
  sendWebhook,
} from '@/lib/webhook';

// Mock DB and Email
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
  isEmailConfiguredAsync: vi.fn(() => Promise.resolve(true)),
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
        url: 'https://hooks.example.com/subscriptions',
        secret: 'secret',
        events: ['subscription'],
      },
    ])
  ),
  createSubscriptionWebhookPayload: vi.fn((data) => ({
    event: 'subscription',
    timestamp: '2026-06-10T10:00:00.000Z',
    data,
  })),
}));

describe('processSubscriptions', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should send notification when entering the window (Missed Cron scenario)', async () => {
    // Setup:
    // Today: 2026-06-10
    // NextBilling: 2026-06-15 (5 days away)
    // LeadTime: 7 days
    // WindowStart: 2026-06-08 (Opened 2 days ago)
    // lastSent: null (Never sent)
    const today = new Date('2026-06-10T10:00:00Z');
    vi.setSystemTime(today);

    const nextBilling = new Date('2026-06-15T10:00:00Z');

    const mockUser = {
      name: 'John Doe',
      email: 'john@example.com',
      defaultSubscriptionReminder: { leadTime: 7 },
    } as UserEntity;

    const mockSub = {
      id: 'sub-1',
      name: 'Netflix',
      isActive: true,
      isArchived: false,
      nextBillingDate: nextBilling,
      reminderLeadTime: 7, // Default
      lastReminderSentAt: null, // Never sent
      user: mockUser,
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    // Act
    const stats = await processSubscriptions(mockEm);

    // Assert
    expect(stats.sent).toBe(1);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(persistMock).toHaveBeenCalledTimes(1);
    expect(flushMock).toHaveBeenCalledTimes(1);

    // Check if LastReminderSentAt was updated to "Now"
    expect(mockSub.lastReminderSentAt).toEqual(today);
  });

  it('should NOT send notification if already sent within this window (Idempotency)', async () => {
    // Setup:
    // Today: 2026-06-10
    // NextBilling: 2026-06-15
    // WindowStart: 2026-06-08
    // LastSent: 2026-06-09 (Yesterday, so inside window)
    const today = new Date('2026-06-10T10:00:00Z');
    vi.setSystemTime(today);

    const nextBilling = new Date('2026-06-15T10:00:00Z');
    const lastSent = new Date('2026-06-09T10:00:00Z');

    const mockUser = {
      name: 'John Doe',
      email: 'john@example.com',
    } as UserEntity;

    const mockSub = {
      id: 'sub-idempotent',
      name: 'Spotify',
      isActive: true,
      isArchived: false,
      nextBillingDate: nextBilling,
      reminderLeadTime: 7,
      lastReminderSentAt: lastSent, // Already sent inside window
      user: mockUser,
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    // Act
    const stats = await processSubscriptions(mockEm);

    // Assert
    expect(stats.sent).toBe(0);
    expect(persistMock).not.toHaveBeenCalled();
    expect(flushMock).not.toHaveBeenCalled();
  });

  it('should NOT send notification if outside window (Too Early)', async () => {
    // Setup:
    // Today: 2026-06-01
    // NextBilling: 2026-06-15
    // WindowStart: 2026-06-08
    // LastSent: null
    // Result: Not in danger zone yet
    const today = new Date('2026-06-01T10:00:00Z');
    vi.setSystemTime(today);

    const nextBilling = new Date('2026-06-15T10:00:00Z');

    const mockUser = { name: 'John Doe' } as UserEntity;

    const mockSub = {
      id: 'sub-early',
      name: 'Spotify',
      isActive: true,
      isArchived: false,
      nextBillingDate: nextBilling,
      reminderLeadTime: 7,
      lastReminderSentAt: null,
      user: mockUser,
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    // Act
    const stats = await processSubscriptions(mockEm);

    // Assert
    expect(stats.sent).toBe(0);
  });

  it('should send again if lastSent was BEFORE the current window (Previous Cycle)', async () => {
    // Setup:
    // Today: 2026-06-10
    // NextBilling: 2026-06-15
    // WindowStart: 2026-06-08
    // LastSent: 2026-05-15 (Last month's reminder)
    const today = new Date('2026-06-10T10:00:00Z');
    vi.setSystemTime(today);

    const nextBilling = new Date('2026-06-15T10:00:00Z');
    const lastSent = new Date('2026-05-15T10:00:00Z');

    const mockUser = {
      name: 'John Doe',
      email: 'john@example.com',
    } as UserEntity;

    const mockSub = {
      id: 'sub-recur',
      name: 'Monthly Sub',
      isActive: true,
      isArchived: false,
      nextBillingDate: nextBilling,
      reminderLeadTime: 7,
      lastReminderSentAt: lastSent, // Sent long ago (valid for checking again)
      user: mockUser,
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    // Act
    const stats = await processSubscriptions(mockEm);

    // Assert
    expect(stats.sent).toBe(1);
    expect(mockSub.lastReminderSentAt).toEqual(today);
  });

  it('should send a subscription webhook payload for payment due reminders', async () => {
    const today = new Date('2026-06-10T10:00:00Z');
    vi.setSystemTime(today);

    const nextBilling = new Date('2026-06-12T10:00:00Z');
    const mockUser = {
      name: 'John Doe',
      email: 'john@example.com',
      notificationWebhook: {
        enabled: true,
        url: 'https://user.example.com/hook',
        events: ['subscription'],
      },
    } as UserEntity;

    const mockSub = {
      id: 'sub-webhook',
      name: 'Netflix',
      amount: 9.99,
      currency: 'USD',
      url: 'https://console.hetzner.cloud/projects/123',
      category: { name: 'Infrastructure' },
      isActive: true,
      isArchived: false,
      nextBillingDate: nextBilling,
      reminderLeadTime: 7,
      lastReminderSentAt: null,
      user: mockUser,
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    const stats = await processSubscriptions(mockEm);

    expect(stats.sent).toBe(1);
    expect(resolveWebhookTargets).toHaveBeenCalledWith('subscription', mockUser);
    expect(createSubscriptionWebhookPayload).toHaveBeenCalledWith({
      action: 'payment_due',
      subscriptionId: 'sub-webhook',
      name: 'Netflix',
      amount: 9.99,
      currency: 'USD',
      nextBillingDate: nextBilling,
      daysUntil: 2,
      categoryName: 'Infrastructure',
      url: 'https://console.hetzner.cloud/projects/123',
    });
    expect(sendWebhook).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'subscription',
        data: expect.objectContaining({
          action: 'payment_due',
          subscriptionId: 'sub-webhook',
        }),
      }),
      expect.objectContaining({
        url: 'https://hooks.example.com/subscriptions',
      })
    );
  });

  it('should let item repeat override the user default repeat', async () => {
    const today = new Date('2026-06-10T10:00:00Z');
    vi.setSystemTime(today);

    const mockSub = {
      id: 'sub-repeat-item',
      name: 'Item Override',
      isActive: true,
      isArchived: false,
      nextBillingDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: 7,
      reminderRepeat: 'none',
      lastReminderSentAt: new Date('2026-06-09T10:00:00Z'),
      user: {
        name: 'John Doe',
        email: 'john@example.com',
        defaultSubscriptionReminder: { leadTime: 7, repeat: 'once_daily' },
      },
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    const stats = await processSubscriptions(mockEm);

    expect(stats.sent).toBe(0);
    expect(persistMock).not.toHaveBeenCalled();
  });

  it('should use user default repeat when subscription repeat is missing', async () => {
    const today = new Date('2026-06-10T10:00:00Z');
    vi.setSystemTime(today);

    const mockSub = {
      id: 'sub-repeat-default',
      name: 'Default Repeat',
      isActive: true,
      isArchived: false,
      nextBillingDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: 7,
      lastReminderSentAt: new Date('2026-06-09T10:00:00Z'),
      user: {
        name: 'John Doe',
        email: 'john@example.com',
        defaultSubscriptionReminder: { leadTime: 7, repeat: 'once_daily' },
      },
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    const stats = await processSubscriptions(mockEm);

    expect(stats.sent).toBe(1);
    expect(mockSub.lastReminderSentAt).toEqual(today);
  });

  it('should send once_daily subscriptions again on a new day inside the billing window', async () => {
    const today = new Date('2026-06-10T10:00:00Z');
    vi.setSystemTime(today);

    const mockSub = {
      id: 'sub-once-daily',
      name: 'Daily Sub',
      isActive: true,
      isArchived: false,
      nextBillingDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: 7,
      reminderRepeat: 'once_daily',
      lastReminderSentAt: new Date('2026-06-09T10:00:00Z'),
      user: { name: 'John Doe', email: 'john@example.com' },
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    const stats = await processSubscriptions(mockEm);

    expect(stats.sent).toBe(1);
  });

  it('should send twice_daily subscriptions again in the opposite half-day', async () => {
    const today = new Date('2026-06-10T14:00:00Z');
    vi.setSystemTime(today);

    const mockSub = {
      id: 'sub-twice-daily',
      name: 'Twice Daily Sub',
      isActive: true,
      isArchived: false,
      nextBillingDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: 7,
      reminderRepeat: 'twice_daily',
      lastReminderSentAt: new Date('2026-06-10T09:00:00Z'),
      user: { name: 'John Doe', email: 'john@example.com' },
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    const stats = await processSubscriptions(mockEm);

    expect(stats.sent).toBe(1);
  });

  it('should not keep repeating overdue subscriptions after catch-up was sent', async () => {
    const today = new Date('2026-06-17T10:00:00Z');
    vi.setSystemTime(today);

    const mockSub = {
      id: 'sub-overdue-repeat',
      name: 'Overdue Sub',
      isActive: true,
      isArchived: false,
      nextBillingDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: 7,
      reminderRepeat: 'once_daily',
      lastReminderSentAt: new Date('2026-06-16T10:00:00Z'),
      user: { name: 'John Doe', email: 'john@example.com' },
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    const stats = await processSubscriptions(mockEm);

    expect(stats.sent).toBe(0);
    expect(persistMock).not.toHaveBeenCalled();
  });

  it('should treat cross-domain subscription repeat values as none', async () => {
    const today = new Date('2026-06-10T10:00:00Z');
    vi.setSystemTime(today);

    const mockSub = {
      id: 'sub-invalid-repeat',
      name: 'Invalid Repeat Sub',
      isActive: true,
      isArchived: false,
      nextBillingDate: new Date('2026-06-15T10:00:00Z'),
      reminderLeadTime: 7,
      reminderRepeat: 'daily',
      lastReminderSentAt: new Date('2026-06-09T10:00:00Z'),
      user: {
        name: 'John Doe',
        email: 'john@example.com',
        defaultSubscriptionReminder: { leadTime: 7, repeat: 'once_daily' },
      },
    } as unknown as SubscriptionEntity;

    findMock.mockResolvedValue([mockSub]);

    const stats = await processSubscriptions(mockEm);

    expect(stats.sent).toBe(0);
    expect(persistMock).not.toHaveBeenCalled();
  });
});
