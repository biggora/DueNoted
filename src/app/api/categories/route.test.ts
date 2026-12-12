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

describe('/api/categories', () => {
  const mockEM = {
    find: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
    count: vi.fn().mockResolvedValue(0),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  const asApiKey = (permission: ApiKeyPermission, role = 'user') => {
    (headers as Mock).mockResolvedValue({
      get: vi.fn((name: string) => (name === 'x-api-key' ? 'sk_test' : null)),
    });
    vi.mocked(validateApiKey).mockResolvedValue({ userId: 'user-1', role, permission });
  };
  const asAnonymous = () => {
    (headers as Mock).mockResolvedValue({ get: vi.fn(() => null) });
  };

  describe('GET', () => {
    it('should return system and user categories', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.find.mockResolvedValue([{ id: 'cat-1', name: 'System Cat', isSystem: true }]);

      const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(1);
      expect(mockEM.find).toHaveBeenCalled();
    });
  });

  describe('POST', () => {
    it('should create a new category', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-id', ...data }));

      const request = new Request('http://localhost', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Personal',
          color: '#ff0000',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.data.name).toBe('Personal');
    });
  });
  describe('API key auth', () => {
    const postRequest = () =>
      new Request('http://localhost', {
        method: 'POST',
        body: JSON.stringify({ name: 'Personal', color: '#ff0000' }),
      });

    it('should return 401 without auth', async () => {
      asAnonymous();
      const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
      expect(response.status).toBe(401);
    });

    it('should let a read-only key list categories', async () => {
      asApiKey(ApiKeyPermission.READ_ONLY);
      mockEM.find.mockResolvedValue([{ id: 'cat-1', name: 'System Cat', isSystem: true }]);
      const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
      expect(response.status).toBe(200);
    });

    it('should return 403 for a read-only key on POST', async () => {
      asApiKey(ApiKeyPermission.READ_ONLY);
      const response = await POST(postRequest(), { params: Promise.resolve({}) });
      const data = await response.json();
      expect(response.status).toBe(403);
      expect(data.message).toBe('missing scope: categories:create');
      expect(mockEM.persist).not.toHaveBeenCalled();
    });

    it('should let a sync key create a category', async () => {
      asApiKey(ApiKeyPermission.SYNC);
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-id', ...data }));
      const response = await POST(postRequest(), { params: Promise.resolve({}) });
      expect(response.status).toBe(201);
    });
  });
});
