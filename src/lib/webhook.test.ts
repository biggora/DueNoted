import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  signPayload,
  sendWebhook,
  sendTestWebhook,
  createReminderWebhookPayload,
  createSubscriptionWebhookPayload,
  createDocumentWebhookPayload,
  isWebhookEnabled,
  isEventEnabled,
} from './webhook';
import { getWebhookConfig } from '@/lib/settings';

vi.mock('@/lib/settings', () => ({
  getWebhookConfig: vi.fn(),
}));

describe('webhook', () => {
  const mockConfig = {
    enabled: true,
    url: 'https://webhook.site/test',
    secret: 'test-secret',
    events: ['reminder', 'subscription'],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T12:00:00Z'));
  });

  describe('signPayload', () => {
    it('should generate a valid HMAC-SHA256 signature', () => {
      const payload = 'test-payload';
      const secret = 'secret';
      const signature = signPayload(payload, secret);
      // Expected signature for 'test-payload' with 'secret' (SHA256)
      expect(signature).toBe('5ec8e221733f2438d7ff89229e4dbbb980391e220c8161f17c411957b4364c58');
    });
  });

  describe('sendWebhook', () => {
    it('should return error if not configured', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(null);
      const result = await sendWebhook({
        event: 'test',
        timestamp: new Date().toISOString(),
        data: {},
      });
      expect(result.success).toBe(false);
      expect(result.error).toBe('Webhook not configured');
    });

    it('should send webhook with correct headers and signature', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);
      vi.mocked(global.fetch).mockResolvedValue({
        ok: true,
        status: 200,
      } as Response);

      const payload = {
        event: 'reminder',
        timestamp: new Date().toISOString(),
        data: { id: 1 },
      };

      const result = await sendWebhook(payload);

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        mockConfig.url,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-Webhook-Event': 'reminder',
            'X-Webhook-Signature': expect.stringContaining('sha256='),
          }),
          body: JSON.stringify(payload),
        })
      );
    });

    it('should handle fetch errors', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);
      vi.mocked(global.fetch).mockRejectedValue(new Error('Network error'));

      const result = await sendWebhook({
        event: 'test',
        timestamp: new Date().toISOString(),
        data: {},
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error');
    });
  });

  describe('Payload Creators', () => {
    it('should create valid reminder payload', () => {
      const date = new Date('2024-02-01');
      const payload = createReminderWebhookPayload({
        title: 'Title',
        message: 'Message',
        targetDate: date,
        daysUntil: 5,
      });

      expect(payload.event).toBe('reminder');
      expect(payload.data.title).toBe('Title');
      expect(payload.data.daysUntil).toBe(5);
      expect(payload.data.content).toContain('**Title**');
    });

    it('should create valid subscription payload', () => {
      const payload = createSubscriptionWebhookPayload({
        action: 'payment_due',
        subscriptionId: 'sub_123',
        name: 'Netflix',
        amount: 9.99,
        currency: 'USD',
      });

      expect(payload.event).toBe('subscription');
      expect(payload.data.action).toBe('payment_due');
      expect(payload.data.name).toBe('Netflix');
    });

    it('should create valid document payload', () => {
      const payload = createDocumentWebhookPayload({
        action: 'expiring',
        documentId: 'doc_456',
        name: 'Passport',
        expiryDate: new Date('2025-01-01'),
      });

      expect(payload.event).toBe('document');
      expect(payload.data.action).toBe('expiring');
      expect(payload.data.name).toBe('Passport');
    });
  });

  describe('Status Helpers', () => {
    it('should check if webhook is enabled', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);
      expect(await isWebhookEnabled()).toBe(true);

      vi.mocked(getWebhookConfig).mockResolvedValue({ ...mockConfig, enabled: false });
      expect(await isWebhookEnabled()).toBe(false);
    });

    it('should check if event is enabled', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);
      expect(await isEventEnabled('reminder')).toBe(true);
      expect(await isEventEnabled('document')).toBe(false);
    });
  });

  describe('sendTestWebhook', () => {
    it('should send test webhook to specified URL', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);
      vi.mocked(global.fetch).mockResolvedValue({ ok: true, status: 200 } as Response);

      const result = await sendTestWebhook('https://test-url.com');

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith('https://test-url.com', expect.any(Object));
    });
  });
});
