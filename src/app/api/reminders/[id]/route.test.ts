import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, PATCH, DELETE } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('next/headers');
vi.mock('@/lib/api-key', () => ({
  validateApiKey: vi.fn(),
}));

describe('/api/reminders/[id]', () => {
  const mockDeleteFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
    remove: vi.fn(() => ({ flush: mockDeleteFlush })),
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  describe('GET /api/reminders/[id]', () => {
    it('should return 200 and reminder data', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      const mockReminder = {
        id: 'reminder-1',
        title: 'Test Reminder',
        amount: 100,
        user: 'user-1',
      };
      mockEM.findOne.mockResolvedValue(mockReminder);

      const request = new Request('http://localhost/api/reminders/reminder-1');
      const context = { params: Promise.resolve({ id: 'reminder-1' }) };

      const response = await GET(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toEqual(mockReminder);
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/reminders/reminder-1');
      const context = { params: Promise.resolve({ id: 'reminder-1' }) };

      const response = await GET(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when reminder not found', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/reminders/nonexistent');
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await GET(request, context);

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/reminders/[id]', () => {
    it('should return 200 on successful update', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      const mockReminder = {
        id: 'reminder-1',
        title: 'Test Reminder',
        amount: 100,
        user: 'user-1',
        updatedAt: new Date(),
      };
      mockEM.findOne.mockResolvedValue(mockReminder);

      const request = new Request('http://localhost/api/reminders/reminder-1', {
        method: 'PATCH',
        body: JSON.stringify({ title: 'Updated Reminder', amount: 200 }),
      });
      const context = { params: Promise.resolve({ id: 'reminder-1' }) };

      const response = await PATCH(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockEM.flush).toHaveBeenCalled();
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/reminders/reminder-1', {
        method: 'PATCH',
        body: JSON.stringify({ title: 'Updated' }),
      });
      const context = { params: Promise.resolve({ id: 'reminder-1' }) };

      const response = await PATCH(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when reminder not found', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/reminders/nonexistent', {
        method: 'PATCH',
        body: JSON.stringify({ title: 'Updated' }),
      });
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await PATCH(request, context);

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/reminders/[id]', () => {
    it('should return 200 on successful delete', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      const mockReminder = {
        id: 'reminder-1',
        title: 'Test Reminder',
        user: 'user-1',
      };
      mockEM.findOne.mockResolvedValue(mockReminder);

      const request = new Request('http://localhost/api/reminders/reminder-1', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'reminder-1' }) };

      const response = await DELETE(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe('Reminder deleted');
      expect(mockEM.remove).toHaveBeenCalledWith(mockReminder);
      expect(mockDeleteFlush).toHaveBeenCalled();
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/reminders/reminder-1', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'reminder-1' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when reminder not found', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/reminders/nonexistent', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(404);
    });
  });

  describe('API key authentication', () => {
    const context = { params: Promise.resolve({ id: 'reminder-1' }) };
    const url = 'http://localhost/api/reminders/reminder-1';

    function useApiKey(permission: ApiKeyPermission) {
      mockHeaders.get.mockImplementation((name: string) => (name === 'x-api-key' ? 'key' : null));
      vi.mocked(validateApiKey).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
      mockEM.findOne.mockResolvedValue({ id: 'reminder-1', user: 'user-1', updatedAt: new Date() });
    }

    it('read-only key can GET but not PATCH or DELETE', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);

      expect((await GET(new Request(url), context)).status).toBe(200);
      const patch = new Request(url, { method: 'PATCH', body: JSON.stringify({ title: 'X' }) });
      expect((await PATCH(patch, context)).status).toBe(403);
      expect((await DELETE(new Request(url, { method: 'DELETE' }), context)).status).toBe(403);
      expect(mockEM.flush).not.toHaveBeenCalled();
      expect(mockEM.remove).not.toHaveBeenCalled();
    });

    it('sync key cannot PATCH', async () => {
      useApiKey(ApiKeyPermission.SYNC);

      const patch = new Request(url, { method: 'PATCH', body: JSON.stringify({ title: 'X' }) });
      expect((await PATCH(patch, context)).status).toBe(403);
      expect(mockEM.flush).not.toHaveBeenCalled();
    });

    it('full-access key can PATCH and DELETE', async () => {
      useApiKey(ApiKeyPermission.FULL_ACCESS);

      const patch = new Request(url, { method: 'PATCH', body: JSON.stringify({ title: 'X' }) });
      expect((await PATCH(patch, context)).status).toBe(200);
      expect((await DELETE(new Request(url, { method: 'DELETE' }), context)).status).toBe(200);
    });

    it('scopes lookups to the key owner so other users reminders are 404', async () => {
      useApiKey(ApiKeyPermission.FULL_ACCESS);
      mockEM.findOne.mockResolvedValue(null);

      const response = await GET(new Request(url), context);

      expect(response.status).toBe(404);
      expect(mockEM.findOne).toHaveBeenCalledWith(expect.anything(), {
        id: 'reminder-1',
        user: 'user-1',
      });
    });

    it('returns 401 for an invalid key', async () => {
      mockHeaders.get.mockImplementation((name: string) => (name === 'x-api-key' ? 'bad' : null));
      vi.mocked(validateApiKey).mockResolvedValue(null);

      expect((await GET(new Request(url), context)).status).toBe(401);
    });
  });
});
