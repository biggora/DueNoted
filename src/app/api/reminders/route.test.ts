import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));
vi.mock('@/lib/api-key', () => ({
  validateApiKey: vi.fn(),
}));

describe('/api/reminders', () => {
  const mockEM = {
    findAndCount: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('GET', () => {
    it('should return reminders', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findAndCount.mockResolvedValue([[{ id: 'rem-1', title: 'Test Reminder' }], 1]);

      const response = await GET(new Request('http://localhost/api/reminders'), {
        params: Promise.resolve({}),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data).toHaveLength(1);
    });
  });

  describe('POST', () => {
    it('should create reminder', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-rem', ...data }));

      const request = new Request('http://localhost/api/reminders', {
        method: 'POST',
        body: JSON.stringify({ title: 'New Reminder', dueDate: new Date().toISOString() }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.data.title).toBe('New Reminder');
    });
  });

  describe('API key authentication', () => {
    function useApiKey(permission: ApiKeyPermission) {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-api-key' ? 'key' : null)),
      });
      vi.mocked(validateApiKey).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
    }

    function postRequest() {
      return new Request('http://localhost/api/reminders', {
        method: 'POST',
        body: JSON.stringify({ title: 'New Reminder', dueDate: new Date().toISOString() }),
      });
    }

    it('read-only key can GET (scoped to key owner) but not POST', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);
      mockEM.findAndCount.mockResolvedValue([[{ id: 'rem-1' }], 1]);

      const getResponse = await GET(new Request('http://localhost/api/reminders'), {
        params: Promise.resolve({}),
      });
      expect(getResponse.status).toBe(200);
      expect(mockEM.findAndCount).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ user: 'user-1' }),
        expect.any(Object)
      );

      const postResponse = await POST(postRequest(), { params: Promise.resolve({}) });
      expect(postResponse.status).toBe(403);
      expect(mockEM.flush).not.toHaveBeenCalled();
    });

    it('sync key can POST and the reminder is owned by the key owner', async () => {
      useApiKey(ApiKeyPermission.SYNC);
      mockEM.create.mockImplementation((_entity, data) => ({ id: 'new-rem', ...data }));

      const response = await POST(postRequest(), { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.data.user).toBe('user-1');
    });

    it('returns 401 with neither JWT nor API key', async () => {
      (headers as Mock).mockResolvedValue({ get: vi.fn().mockReturnValue(null) });

      const response = await GET(new Request('http://localhost/api/reminders'), {
        params: Promise.resolve({}),
      });

      expect(response.status).toBe(401);
    });
  });
});
