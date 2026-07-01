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
  });
});
