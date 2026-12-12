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
  resolveWebhookTargets,
  getUserWebhookTargets,
  sanitizeWebhookTargets,
  createRequestBody,
  WebhookFormats,
} from './webhook';
import { getWebhookConfig } from '@/lib/settings';
import { UserWebhookTarget } from '@/entities/User.entity';

vi.mock('@/lib/settings', () => ({
  getWebhookConfig: vi.fn(),
}));

describe('webhook', () => {
  const mockConfig = {
    enabled: true,
    url: 'https://webhook.site/test',
    secret: 'test-secret',
    events: ['reminder', 'subscription'],
    format: 'auto' as const,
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
            username: 'DueNoted',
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

  describe('request body formats', () => {
    const payload = {
      event: 'reminder',
      timestamp: '2024-01-01T12:00:00.000Z',
      data: { content: '**Upcoming Reminder**\nPassport expires in 7 days\nDate: 19.12.2026' },
    };
    const genericUrl = 'https://hooks.example.com/webhook';

    it('exposes the five supported formats', () => {
      expect([...WebhookFormats]).toEqual(['auto', 'json', 'discord', 'slack', 'text']);
    });

    it('json keeps the generic payload', () => {
      expect(createRequestBody(payload, genericUrl, 'json')).toBe(JSON.stringify(payload));
      // an explicit format wins over the URL
      expect(createRequestBody(payload, 'https://discord.com/api/webhooks/1/t', 'json')).toBe(
        JSON.stringify(payload)
      );
    });

    it('discord sends content, username and no mentions', () => {
      expect(JSON.parse(createRequestBody(payload, genericUrl, 'discord'))).toEqual({
        content: payload.data.content,
        username: 'DueNoted',
        allowed_mentions: { parse: [] },
      });
    });

    it('slack sends text only', () => {
      expect(JSON.parse(createRequestBody(payload, genericUrl, 'slack'))).toEqual({
        text: payload.data.content,
      });
    });

    it('text sends exactly content and author', () => {
      const body = JSON.parse(createRequestBody(payload, genericUrl, 'text'));
      expect(Object.keys(body).sort()).toEqual(['author', 'content']);
      expect(body).toEqual({ content: payload.data.content, author: 'DueNoted' });
    });

    it('limits content to 2000 characters and falls back to a generic line', () => {
      const long = { ...payload, data: { content: 'x'.repeat(3000) } };
      expect(JSON.parse(createRequestBody(long, genericUrl, 'text')).content).toHaveLength(2000);
      const empty = { ...payload, data: {} };
      expect(JSON.parse(createRequestBody(empty, genericUrl, 'text')).content).toBe(
        'DueNoted reminder notification'
      );
    });

    it('auto detects Discord, Slack and falls back to json', () => {
      const discord = JSON.parse(
        createRequestBody(payload, 'https://discord.com/api/webhooks/1/t')
      );
      expect(discord.allowed_mentions).toEqual({ parse: [] });
      const discordApp = JSON.parse(
        createRequestBody(payload, 'https://discordapp.com/api/webhooks/1/t', 'auto')
      );
      expect(discordApp.username).toBe('DueNoted');
      expect(
        JSON.parse(createRequestBody(payload, 'https://hooks.slack.com/services/T/B/x', 'auto'))
      ).toEqual({ text: payload.data.content });
      expect(createRequestBody(payload, genericUrl, 'auto')).toBe(JSON.stringify(payload));
      expect(createRequestBody(payload, 'https://discord.com/other', 'auto')).toBe(
        JSON.stringify(payload)
      );
    });

    it.each(WebhookFormats)('signs the exact body that is sent (%s)', async (format) => {
      vi.mocked(global.fetch).mockResolvedValue({ ok: true, status: 200 } as Response);

      await sendWebhook(payload, {
        enabled: true,
        url: genericUrl,
        secret: 'sig-secret',
        events: ['reminder'],
        format,
      });

      const init = vi.mocked(global.fetch).mock.calls[0][1] as RequestInit;
      expect(init.body).toBe(createRequestBody(payload, genericUrl, format));
      expect((init.headers as Record<string, string>)['X-Webhook-Signature']).toBe(
        `sha256=${signPayload(init.body as string, 'sig-secret')}`
      );
    });

    it('test webhooks use the configured format', async () => {
      vi.mocked(global.fetch).mockResolvedValue({ ok: true, status: 200 } as Response);

      await sendTestWebhook(undefined, {
        enabled: true,
        url: genericUrl,
        events: ['test'],
        format: 'text',
      });

      const init = vi.mocked(global.fetch).mock.calls[0][1] as RequestInit;
      expect(JSON.parse(init.body as string)).toEqual({
        content: 'This is a test webhook from DueNoted',
        author: 'DueNoted',
      });
    });
  });

  describe('getUserWebhookTargets', () => {
    const target: UserWebhookTarget = {
      id: 't1',
      name: 'Dashboard',
      enabled: true,
      url: 'https://dash.example.com/hook',
      secret: 's',
      format: 'text',
      events: ['reminder'],
    };

    it('returns the saved list when present, even if empty', () => {
      expect(getUserWebhookTargets({ notificationWebhooks: [target] })).toEqual([target]);
      expect(
        getUserWebhookTargets({
          notificationWebhooks: [],
          notificationWebhook: {
            enabled: true,
            url: 'https://x.example.com',
            events: ['reminder'],
          },
        })
      ).toEqual([]);
    });

    it('maps the legacy single webhook to one auto target', () => {
      const legacy = {
        enabled: true,
        url: 'https://discord.com/api/webhooks/1/token',
        events: ['reminder', 'subscription', 'document'] as UserWebhookTarget['events'],
      };

      expect(
        getUserWebhookTargets({ notificationWebhook: legacy, notificationWebhooks: null })
      ).toEqual([{ id: 'legacy', name: 'Webhook', format: 'auto', ...legacy }]);
    });

    it('returns nothing without any configuration', () => {
      expect(getUserWebhookTargets(undefined)).toEqual([]);
      expect(getUserWebhookTargets({})).toEqual([]);
      expect(
        getUserWebhookTargets({ notificationWebhook: { enabled: false, url: '', events: [] } })
      ).toEqual([]);
    });

    it('sanitizes secrets away', () => {
      const [sanitized] = sanitizeWebhookTargets([target]);
      expect(sanitized).toEqual({
        id: 't1',
        name: 'Dashboard',
        enabled: true,
        url: 'https://dash.example.com/hook',
        hasSecret: true,
        format: 'text',
        events: ['reminder'],
      });
      expect(sanitized).not.toHaveProperty('secret');
    });
  });

  describe('resolveWebhookTargets', () => {
    const discordTarget: UserWebhookTarget = {
      id: 'a',
      name: 'Discord',
      enabled: true,
      url: 'https://discord.com/api/webhooks/1/token',
      format: 'discord',
      events: ['reminder', 'document'],
    };
    const dashboardTarget: UserWebhookTarget = {
      id: 'b',
      name: 'Dashboard',
      enabled: true,
      url: 'https://dash.example.com/hook',
      secret: 'dash-secret',
      format: 'text',
      events: ['reminder'],
    };

    it('returns every enabled target subscribed to the event without reading global settings', async () => {
      const result = await resolveWebhookTargets('reminder', {
        notificationWebhooks: [
          discordTarget,
          dashboardTarget,
          { ...dashboardTarget, id: 'c', enabled: false },
        ],
      });

      expect(result).toEqual([
        {
          enabled: true,
          url: discordTarget.url,
          secret: undefined,
          events: ['reminder', 'document'],
          format: 'discord',
          name: 'Discord',
        },
        {
          enabled: true,
          url: dashboardTarget.url,
          secret: 'dash-secret',
          events: ['reminder'],
          format: 'text',
          name: 'Dashboard',
        },
      ]);
      expect(getWebhookConfig).not.toHaveBeenCalled();
    });

    it('only returns targets subscribed to the event', async () => {
      const result = await resolveWebhookTargets('document', {
        notificationWebhooks: [discordTarget, dashboardTarget],
      });

      expect(result.map((item) => item.name)).toEqual(['Discord']);
    });

    it('works for a legacy-only user (one auto target)', async () => {
      const result = await resolveWebhookTargets('subscription', {
        notificationWebhook: {
          enabled: true,
          url: 'https://discord.com/api/webhooks/1/token',
          events: ['reminder', 'subscription', 'document'],
        },
      });

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        url: 'https://discord.com/api/webhooks/1/token',
        format: 'auto',
      });
    });

    it('falls back to the global config for users without enabled targets', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);

      expect(await resolveWebhookTargets('subscription')).toEqual([
        { ...mockConfig, name: 'Global webhook' },
      ]);
      expect(
        await resolveWebhookTargets('reminder', {
          notificationWebhooks: [{ ...discordTarget, enabled: false }],
        })
      ).toHaveLength(1);
    });

    it('does not fall back when the user has enabled targets but none for the event', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);

      const result = await resolveWebhookTargets('subscription', {
        notificationWebhooks: [discordTarget],
      });

      expect(result).toEqual([]);
      expect(getWebhookConfig).not.toHaveBeenCalled();
    });

    it('returns nothing when the global config is missing or ignores the event', async () => {
      vi.mocked(getWebhookConfig).mockResolvedValue(null);
      expect(await resolveWebhookTargets('reminder')).toEqual([]);

      vi.mocked(getWebhookConfig).mockResolvedValue(mockConfig);
      expect(await resolveWebhookTargets('document')).toEqual([]);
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
            username: 'DueNoted',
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
