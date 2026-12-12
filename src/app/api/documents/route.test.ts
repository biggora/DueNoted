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

describe('/api/documents', () => {
  const mockEM = {
    findAndCount: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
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
    it('should return list of documents', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findAndCount.mockResolvedValue([[{ id: 'doc-1', name: 'Passport' }], 1]);

      const request = new Request('http://localhost/api/documents');
      const response = await GET(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(1);
    });
  });

  describe('POST', () => {
    it('should create a new document', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue({ id: 'user-1' });
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-id', ...data }));

      const request = new Request('http://localhost/api/documents', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Passport',
          type: 'passport',
          expiryDate: new Date('2030-01-01').toISOString(),
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.name).toBe('Passport');
      expect(mockEM.persist).toHaveBeenCalled();
      expect(mockEM.flush).toHaveBeenCalled();
    });
  });
  describe('API key auth', () => {
    const postRequest = () =>
      new Request('http://localhost/api/documents', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Passport',
          type: 'passport',
          expiryDate: new Date('2030-01-01').toISOString(),
        }),
      });

    it('should return 401 without auth', async () => {
      asAnonymous();
      const response = await GET(new Request('http://localhost/api/documents'), {
        params: Promise.resolve({}),
      });
      expect(response.status).toBe(401);
    });

    it('should let a read-only key list documents', async () => {
      asApiKey(ApiKeyPermission.READ_ONLY);
      mockEM.findAndCount.mockResolvedValue([[{ id: 'doc-1' }], 1]);
      const response = await GET(new Request('http://localhost/api/documents'), {
        params: Promise.resolve({}),
      });
      expect(response.status).toBe(200);
    });

    it('should return 403 for a read-only key on POST', async () => {
      asApiKey(ApiKeyPermission.READ_ONLY);
      const response = await POST(postRequest(), { params: Promise.resolve({}) });
      const data = await response.json();
      expect(response.status).toBe(403);
      expect(data.message).toBe('missing scope: documents:create');
      expect(mockEM.persist).not.toHaveBeenCalled();
    });

    it('should let a sync key create a document', async () => {
      asApiKey(ApiKeyPermission.SYNC);
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-id', ...data }));
      const response = await POST(postRequest(), { params: Promise.resolve({}) });
      expect(response.status).toBe(201);
    });
  });
});
