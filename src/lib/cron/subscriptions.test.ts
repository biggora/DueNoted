import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { processSubscriptions } from './subscriptions';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { UserEntity } from '@/entities/User.entity';
import { EntityManager } from '@mikro-orm/core';
import { createSubscriptionWebhookPayload, resolveWebhookConfig, sendWebhook } from '@/lib/webhook';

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
  resolveWebhookConfig: vi.fn(() =>
    Promise.resolve({
      enabled: true,
      url: 'https://hooks.example.com/subscriptions',
      secret: 'secret',
      events: ['subscription'],
    })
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
    expect(resolveWebhookConfig).toHaveBeenCalledWith('subscription', mockUser.notificationWebhook);
    expect(createSubscriptionWebhookPayload).toHaveBeenCalledWith({
      action: 'payment_due',
      subscriptionId: 'sub-webhook',
      name: 'Netflix',
      amount: 9.99,
      currency: 'USD',
      nextBillingDate: nextBilling,
      daysUntil: 2,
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
});
