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
  resolveWebhookConfig,
} from './webhook';
import { getWebhookConfig } from '@/lib/settings';
import { UserNotificationWebhookConfig } from '@/entities/User.entity';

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

    it('should send Discord webhooks with top-level content', async () => {
      vi.mocked(global.fetch).mockResolvedValue({
        ok: true,
        status: 204,
      } as Response);

      const payload = {
        event: 'test',
        timestamp: new Date().toISOString(),
        data: {
          message: 'Discord test message',
        },
      };

      const result = await sendWebhook(payload, {
        enabled: true,
        url: 'https://discord.com/api/webhooks/123/token',
        events: ['test'],
      });

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://discord.com/api/webhooks/123/token',
        expect.objectContaining({
          body: JSON.stringify({
            content: 'Discord test message',
            allowed_mentions: { parse: [] },
          }),
        })
      );
    });

    it('should keep generic webhook payload shape for non-Discord URLs', async () => {
      vi.mocked(global.fetch).mockResolvedValue({
        ok: true,
        status: 200,
      } as Response);

      const payload = {
        event: 'test',
        timestamp: new Date().toISOString(),
        data: {
          message: 'Generic test message',
        },
      };

      await sendWebhook(payload, {
        enabled: true,
        url: 'https://hooks.example.com/webhook',
        events: ['test'],
      });

      expect(global.fetch).toHaveBeenCalledWith(
        'https://hooks.example.com/webhook',
        expect.objectContaining({
          body: JSON.stringify(payload),
        })
      );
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

    it('should create valid subscription payload for payment due reminders with message details', () => {
      const payload = createSubscriptionWebhookPayload({
        action: 'payment_due',
        subscriptionId: 'sub_hetzner',
        name: 'Hetzner VPS',
        amount: 4.99,
        currency: 'EUR',
        nextBillingDate: new Date('2026-06-12T10:00:00Z'),
        categoryName: 'Infrastructure',
        url: 'https://console.hetzner.cloud/projects/123',
      });

      expect(payload.event).toBe('subscription');
      expect(payload.data.action).toBe('payment_due');
      expect(payload.data.name).toBe('Hetzner VPS');
      expect(payload.data.categoryName).toBe('Infrastructure');
      expect(payload.data.url).toBe('https://console.hetzner.cloud/projects/123');
      expect(payload.data.formattedNextBillingDate).toBe('12.06.2026');
      expect(payload.data.content).toContain('Subscription payment_due: Hetzner VPS');
      expect(payload.data.content).toContain('Date: 12.06.2026');
      expect(payload.data.content).toContain('Category: Infrastructure');
      expect(payload.data.content).toContain('Amount: 4.99 EUR');
      expect(payload.data.content).toContain('Link: https://console.hetzner.cloud/projects/123');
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

  describe('resolveWebhookConfig', () => {
    it('should use the user config when the event is selected', async () => {
      const userConfig = {
        enabled: true,
        url: 'https://user.example.com/hook',
        secret: 'user-secret',
        events: ['reminder'],
      } satisfies UserNotificationWebhookConfig;

      const result = await resolveWebhookConfig('reminder', userConfig);

      expect(result).toEqual(userConfig);
      expect(getWebhookConfig).not.toHaveBeenCalled();
    });

    it('should fall back to the global config when the user config is missing', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);

      const result = await resolveWebhookConfig('subscription');

      expect(result).toEqual(mockConfig);
    });

    it('should not fall back when the user config is enabled but the event is not selected', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);

      const result = await resolveWebhookConfig('document', {
        enabled: true,
        url: 'https://user.example.com/hook',
        secret: 'user-secret',
        events: ['reminder'],
      });

      expect(result).toBeNull();
      expect(getWebhookConfig).not.toHaveBeenCalled();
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

    it('should send a Discord-compatible test payload when the URL is Discord', async () => {
      vi.mocked(global.fetch).mockResolvedValue({ ok: true, status: 204 } as Response);

      const result = await sendTestWebhook(undefined, {
        enabled: true,
        url: 'https://discord.com/api/webhooks/123/token',
        events: ['test'],
      });

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://discord.com/api/webhooks/123/token',
        expect.objectContaining({
          body: JSON.stringify({
            content: 'This is a test webhook from DueNoted',
            allowed_mentions: { parse: [] },
          }),
        })
      );
    });

    it('should send test webhook using an explicit config without reading global settings', async () => {
      vi.mocked(global.fetch).mockResolvedValue({ ok: true, status: 200 } as Response);

      const result = await sendTestWebhook(undefined, {
        enabled: true,
        url: 'https://user.example.com/hook',
        secret: 'user-secret',
        events: ['reminder'],
      });

      expect(result.success).toBe(true);
      expect(getWebhookConfig).not.toHaveBeenCalled();
      expect(global.fetch).toHaveBeenCalledWith(
        'https://user.example.com/hook',
        expect.objectContaining({
          headers: expect.objectContaining({
            'X-Webhook-Signature': expect.stringContaining('sha256='),
          }),
        })
      );
    });
  });
});
