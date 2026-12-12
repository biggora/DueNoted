import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET, PATCH } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { Mock } from 'vitest';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
  cookies: vi.fn(),
}));

describe('/api/auth/me', () => {
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
  };

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
    role: 'user',
    locale: 'en',
    theme: 'light',
    currency: 'USD',
    defaultReminderDays: [30, 7, 1],
    notificationWebhook: {
      enabled: true,
      url: 'https://example.com/hook',
      secret: 'stored-secret',
      events: ['reminder', 'document'],
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('GET', () => {
    it('should return user data for authenticated user', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(mockUser);

      const request = new Request('http://localhost/api/auth/me');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await GET(request, { params: Promise.resolve({}) } as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.id).toBe('user-1');
      expect(data.data.notificationWebhook).toEqual({
        enabled: true,
        url: 'https://example.com/hook',
        hasSecret: true,
        events: ['reminder', 'document'],
      });
      expect(data.data.notificationWebhook.secret).toBeUndefined();
    });

    it('should expose the legacy webhook as one sanitized auto target', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(mockUser);

      const request = new Request('http://localhost/api/auth/me');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await GET(request, { params: Promise.resolve({}) } as any);
      const data = await response.json();

      expect(data.data.notificationWebhooks).toEqual([
        {
          id: 'legacy',
          name: 'Webhook',
          enabled: true,
          url: 'https://example.com/hook',
          hasSecret: true,
          format: 'auto',
          events: ['reminder', 'document'],
        },
      ]);
      expect(JSON.stringify(data)).not.toContain('stored-secret');
    });

    it('should return 401 if no user-id header', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue(null),
      });

      const request = new Request('http://localhost/api/auth/me');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await GET(request, { params: Promise.resolve({}) } as any);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.success).toBe(false);
    });
  });

  describe('PATCH', () => {
    it('should update user and return 200', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      const userInstance = { ...mockUser };
      mockEM.findOne.mockResolvedValue(userInstance);

      const request = new Request('http://localhost/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated Name' }),
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await PATCH(request, { params: Promise.resolve({}) } as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.name).toBe('Updated Name');
      expect(userInstance.name).toBe('Updated Name');
      expect(mockEM.flush).toHaveBeenCalled();
    });

    it('should preserve the existing webhook secret when the patch sends an empty secret', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      const userInstance = {
        ...mockUser,
        notificationWebhook: {
          enabled: true,
          url: 'https://example.com/original',
          secret: 'old-secret',
          events: ['reminder'],
        },
      };
      mockEM.findOne.mockResolvedValue(userInstance);

      const request = new Request('http://localhost/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          notificationWebhook: {
            enabled: true,
            url: 'https://example.com/updated',
            secret: '',
            events: ['subscription'],
          },
        }),
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await PATCH(request, { params: Promise.resolve({}) } as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(userInstance.notificationWebhook).toEqual({
        enabled: true,
        url: 'https://example.com/updated',
        secret: 'old-secret',
        events: ['subscription'],
      });
      expect(data.data.notificationWebhook).toEqual({
        enabled: true,
        url: 'https://example.com/updated',
        hasSecret: true,
        events: ['subscription'],
      });
      expect(data.data.notificationWebhook.secret).toBeUndefined();
    });

    it('should reject enabled webhook updates without a URL', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue({ ...mockUser });

      const request = new Request('http://localhost/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          notificationWebhook: {
            enabled: true,
            url: '',
            events: ['reminder'],
          },
        }),
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await PATCH(request, { params: Promise.resolve({}) } as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.message).toBe('Validation Error');
      expect(mockEM.flush).not.toHaveBeenCalled();
    });

    describe('notificationWebhooks', () => {
      const patch = async (user: unknown, body: unknown) => {
        (headers as Mock).mockResolvedValue({ get: vi.fn().mockReturnValue('user-1') });
        mockEM.findOne.mockResolvedValue(user);
        const request = new Request('http://localhost/api/auth/me', {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const response = await PATCH(request, { params: Promise.resolve({}) } as any);
        return { response, data: await response.json() };
      };

      const stored = [
        {
          id: 'a',
          name: 'Discord',
          enabled: true,
          url: 'https://discord.com/api/webhooks/1/t',
          secret: 'secret-a',
          format: 'discord',
          events: ['reminder'],
        },
        {
          id: 'b',
          name: 'Dashboard',
          enabled: true,
          url: 'https://dash.example.com/hook',
          secret: 'secret-b',
          format: 'text',
          events: ['reminder'],
        },
      ];

      const entry = (overrides: Record<string, unknown>) => ({
        name: 'Hook',
        enabled: true,
        url: 'https://example.com/new',
        format: 'text',
        events: ['reminder'],
        ...overrides,
      });

      it('keeps the secret per id, replaces it when given and clears it on null', async () => {
        const user = { ...mockUser, notificationWebhooks: structuredClone(stored) };

        const { response, data } = await patch(user, {
          notificationWebhooks: [
            entry({ id: 'a', secret: '' }),
            entry({ id: 'b', secret: null }),
            entry({ id: 'new-1', secret: 'fresh' }),
            entry({ id: 'zzz' }),
          ],
        });

        expect(response.status).toBe(200);
        const saved = (user as { notificationWebhooks: Array<Record<string, unknown>> })
          .notificationWebhooks;
        expect(saved[0].secret).toBe('secret-a');
        expect(saved[1]).not.toHaveProperty('secret');
        expect(saved[2].secret).toBe('fresh');
        expect(saved[3]).not.toHaveProperty('secret');
        expect(
          data.data.notificationWebhooks.map((t: { hasSecret: boolean }) => t.hasSecret)
        ).toEqual([true, false, true, false]);
        expect(JSON.stringify(data)).not.toContain('secret-a');
        expect(mockEM.flush).toHaveBeenCalled();
      });

      it('does not hand the secret of one target to another one', async () => {
        const user = { ...mockUser, notificationWebhooks: structuredClone(stored) };

        await patch(user, { notificationWebhooks: [entry({ id: 'b' }), entry({ id: 'c' })] });

        const saved = (user as { notificationWebhooks: Array<Record<string, unknown>> })
          .notificationWebhooks;
        expect(saved[0].secret).toBe('secret-b');
        expect(saved[1]).not.toHaveProperty('secret');
      });

      it('generates ids for new targets and retires the legacy webhook', async () => {
        const user: Record<string, unknown> = { ...mockUser };

        const { response, data } = await patch(user, {
          notificationWebhooks: [entry({ secret: 'abc' })],
        });

        expect(response.status).toBe(200);
        const [saved] = user.notificationWebhooks as Array<Record<string, unknown>>;
        expect(saved.id).toEqual(expect.stringMatching(/^[0-9a-f-]{36}$/));
        expect(user.notificationWebhook).toBeNull();
        expect(data.data.notificationWebhooks).toHaveLength(1);
        expect(data.data.notificationWebhooks[0].id).toBe(saved.id);
      });

      it('carries the legacy secret over when the legacy target is saved back', async () => {
        const user: Record<string, unknown> = { ...mockUser };

        await patch(user, { notificationWebhooks: [entry({ id: 'legacy', secret: '' })] });

        expect((user.notificationWebhooks as Array<Record<string, unknown>>)[0].secret).toBe(
          'stored-secret'
        );
      });

      it('accepts an empty list', async () => {
        const user: Record<string, unknown> = { ...mockUser };

        const { response, data } = await patch(user, { notificationWebhooks: [] });

        expect(response.status).toBe(200);
        expect(user.notificationWebhooks).toEqual([]);
        expect(data.data.notificationWebhooks).toEqual([]);
      });

      it.each([
        ['more than 10 targets', Array.from({ length: 11 }, () => entry({}))],
        ['an empty name', [entry({ name: ' ' })]],
        ['a name over 60 characters', [entry({ name: 'x'.repeat(61) })]],
        ['a non-http URL', [entry({ url: 'ftp://example.com/hook' })]],
        ['an enabled target without URL', [entry({ url: '' })]],
        ['an unknown format', [entry({ format: 'xml' })]],
        ['an unknown event', [entry({ events: ['nope'] })]],
      ])('rejects %s', async (_label, notificationWebhooks) => {
        const { response } = await patch({ ...mockUser }, { notificationWebhooks });

        expect(response.status).toBe(400);
        expect(mockEM.flush).not.toHaveBeenCalled();
      });

      it('accepts a disabled target with an empty URL', async () => {
        const { response } = await patch(
          { ...mockUser },
          { notificationWebhooks: [entry({ enabled: false, url: '' })] }
        );

        expect(response.status).toBe(200);
      });
    });
  });
});
