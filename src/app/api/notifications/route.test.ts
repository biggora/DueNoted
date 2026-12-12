import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers');

describe('/api/notifications', () => {
  const mockEM = {
    findAndCount: vi.fn(),
    nativeUpdate: vi.fn(),
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  describe('GET /api/notifications', () => {
    it('should return 200 and paginated notifications', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      const mockNotifications = [
        { id: '1', message: 'Notification 1', isRead: false },
        { id: '2', message: 'Notification 2', isRead: true },
      ];
      mockEM.findAndCount.mockResolvedValue([mockNotifications, 2]);

      const request = new Request('http://localhost/api/notifications?page=1&limit=10');

      const response = await GET(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(2);
      expect(data.pagination.total).toBe(2);
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/notifications');

      const response = await GET(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });

    it('should filter notifications by type', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findAndCount.mockResolvedValue([[], 0]);

      const request = new Request('http://localhost/api/notifications?type=warning');

      const response = await GET(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(200);
      expect(mockEM.findAndCount).toHaveBeenCalled();
    });

    it('should filter notifications by read status', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findAndCount.mockResolvedValue([[], 0]);

      const request = new Request('http://localhost/api/notifications?isRead=false');

      const response = await GET(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(200);
      expect(mockEM.findAndCount).toHaveBeenCalled();
    });
  });

  describe('POST /api/notifications', () => {
    it('should return 200 and mark all notifications as read', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.nativeUpdate.mockResolvedValue(5);

      const request = new Request('http://localhost/api/notifications', {
        method: 'POST',
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe('All notifications marked as read');
      expect(mockEM.nativeUpdate).toHaveBeenCalled();
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/notifications', {
        method: 'POST',
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });
  });

  describe('API key authentication', () => {
    const useApiKey = (permission: ApiKeyPermission) => {
      mockHeaders.get.mockImplementation((name: string) =>
        name === 'x-api-key' ? 'sk_testkey' : null
      );
      (validateApiKey as Mock).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
    };

    it('allows a read-only key to list notifications', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);
      mockEM.findAndCount.mockResolvedValue([[], 0]);

      const response = await GET(new Request('http://localhost/api/notifications'), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(200);
      expect(mockEM.findAndCount).toHaveBeenCalled();
    });

    it.each([ApiKeyPermission.READ_ONLY, ApiKeyPermission.SYNC])(
      'returns 403 when a %s key marks all as read',
      async (permission) => {
        useApiKey(permission);

        const response = await POST(
          new Request('http://localhost/api/notifications', { method: 'POST' }),
          { params: Promise.resolve({}) }
        );

        expect(response.status).toBe(403);
        expect(mockEM.nativeUpdate).not.toHaveBeenCalled();
      }
    );

    it('allows a full-access key to mark all as read', async () => {
      useApiKey(ApiKeyPermission.FULL_ACCESS);
      mockEM.nativeUpdate.mockResolvedValue(1);

      const response = await POST(
        new Request('http://localhost/api/notifications', { method: 'POST' }),
        { params: Promise.resolve({}) }
      );

      expect(response.status).toBe(200);
      expect(mockEM.nativeUpdate).toHaveBeenCalled();
    });

    it('returns 401 when the API key is invalid', async () => {
      useApiKey(ApiKeyPermission.FULL_ACCESS);
      (validateApiKey as Mock).mockResolvedValue(null);

      const response = await GET(new Request('http://localhost/api/notifications'), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(401);
    });
  });
});
