import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { sendTestWebhook } from '@/lib/webhook';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));
vi.mock('@/lib/webhook', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/webhook')>()),
  sendTestWebhook: vi.fn(),
}));

describe('POST /api/auth/me/webhook/test', () => {
  const mockEM = {
    findOne: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should return a validation error when the user has no personal webhook URL', async () => {
    (headers as Mock).mockResolvedValue({
      get: vi.fn().mockReturnValue('user-1'),
    });
    mockEM.findOne.mockResolvedValue({
      id: 'user-1',
      notificationWebhook: {
        enabled: false,
        url: '',
        events: ['reminder'],
      },
    });

    const request = new Request('http://localhost/api/auth/me/webhook/test', {
      method: 'POST',
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toMatch(/webhook url/i);
    expect(sendTestWebhook).not.toHaveBeenCalled();
  });

  it('should send a test payload using the current user webhook config', async () => {
    (headers as Mock).mockResolvedValue({
      get: vi.fn().mockReturnValue('user-1'),
    });
    const notificationWebhook = {
      enabled: true,
      url: 'https://example.com/personal',
      secret: 'user-secret',
      events: ['reminder', 'document'],
    };
    mockEM.findOne.mockResolvedValue({
      id: 'user-1',
      notificationWebhook,
    });
    (sendTestWebhook as Mock).mockResolvedValue({
      success: true,
      statusCode: 200,
      responseTime: 12,
    });

    const request = new Request('http://localhost/api/auth/me/webhook/test', {
      method: 'POST',
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    // The legacy webhook is tested as its single auto target
    expect(sendTestWebhook).toHaveBeenCalledWith(undefined, {
      enabled: true,
      url: 'https://example.com/personal',
      secret: 'user-secret',
      events: ['reminder', 'document'],
      format: 'auto',
    });
    expect(data).toEqual({
      success: true,
      data: {
        success: true,
        statusCode: 200,
        responseTime: 12,
        error: undefined,
      },
    });
  });

  describe('multiple targets', () => {
    const user = {
      id: 'user-1',
      notificationWebhooks: [
        {
          id: 'a',
          name: 'Discord',
          enabled: true,
          url: 'https://discord.com/api/webhooks/1/token',
          format: 'discord',
          events: ['reminder'],
        },
        {
          id: 'b',
          name: 'Dashboard',
          enabled: false,
          url: 'https://dash.example.com/hook',
          secret: 'dash-secret',
          format: 'text',
          events: ['document'],
        },
      ],
    };

    const post = async (body?: unknown) => {
      (headers as Mock).mockResolvedValue({ get: vi.fn().mockReturnValue('user-1') });
      mockEM.findOne.mockResolvedValue(user);
      (sendTestWebhook as Mock).mockResolvedValue({ success: true, statusCode: 204 });

      const request = new Request('http://localhost/api/auth/me/webhook/test', {
        method: 'POST',
        ...(body === undefined
          ? {}
          : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await POST(request, { params: Promise.resolve({}) } as any);
      return { response, data: await response.json() };
    };

    it('tests the target with the given id using its format and secret', async () => {
      const { response, data } = await post({ id: 'b' });

      expect(response.status).toBe(200);
      expect(sendTestWebhook).toHaveBeenCalledWith(undefined, {
        enabled: true,
        url: 'https://dash.example.com/hook',
        secret: 'dash-secret',
        events: ['document'],
        format: 'text',
      });
      expect(data.data).toEqual({
        success: true,
        statusCode: 204,
        responseTime: undefined,
        error: undefined,
      });
    });

    it('tests the first target when no body is sent', async () => {
      await post();

      expect(sendTestWebhook).toHaveBeenCalledWith(
        undefined,
        expect.objectContaining({
          url: 'https://discord.com/api/webhooks/1/token',
          format: 'discord',
        })
      );
    });

    it('returns 404 for an unknown id', async () => {
      const { response } = await post({ id: 'missing' });

      expect(response.status).toBe(404);
      expect(sendTestWebhook).not.toHaveBeenCalled();
    });
  });
});
