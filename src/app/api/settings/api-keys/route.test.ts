import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { generateApiKey, validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

const mockHeaders = (values: Record<string, string>) => {
  (headers as Mock).mockResolvedValue({ get: vi.fn((key: string) => values[key] ?? null) });
};

const postRequest = () =>
  new Request('http://localhost', {
    method: 'POST',
    body: JSON.stringify({ name: 'Escalated', permission: ApiKeyPermission.FULL_ACCESS }),
  });

describe('/api/settings/api-keys', () => {
  const mockEM = { find: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    mockEM.find.mockResolvedValue([]);
  });

  describe.each(Object.values(ApiKeyPermission))('authenticated with %s API key', (permission) => {
    beforeEach(() => {
      mockHeaders({ 'x-api-key': 'sk_testkey' });
      (validateApiKey as Mock).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
    });

    it('GET returns 403', async () => {
      const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
      expect(response.status).toBe(403);
      expect(mockEM.find).not.toHaveBeenCalled();
    });

    it('POST returns 403 and does not create a key', async () => {
      const response = await POST(postRequest(), { params: Promise.resolve({}) });
      expect(response.status).toBe(403);
      expect(generateApiKey).not.toHaveBeenCalled();
    });
  });

  describe('authenticated with JWT session', () => {
    beforeEach(() => {
      mockHeaders({ 'x-user-id': 'user-1', 'x-user-role': 'user' });
    });

    it('GET returns 200 with the key list', async () => {
      mockEM.find.mockResolvedValue([
        {
          id: 'key-1',
          name: 'CI',
          prefix: 'sk_abcd',
          permission: ApiKeyPermission.READ_ONLY,
          lastUsedAt: null,
          createdAt: new Date(),
        },
      ]);

      const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data).toHaveLength(1);
      expect(data.data[0].id).toBe('key-1');
    });

    it('POST returns 201 with the plain key', async () => {
      (generateApiKey as Mock).mockResolvedValue({
        id: 'key-2',
        name: 'Escalated',
        prefix: 'sk_abcd',
        permission: ApiKeyPermission.FULL_ACCESS,
        lastUsedAt: null,
        createdAt: new Date(),
        plainKey: 'sk_abcdplain',
      });

      const response = await POST(postRequest(), { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.key).toBe('sk_abcdplain');
      expect(generateApiKey).toHaveBeenCalledWith(
        'Escalated',
        ApiKeyPermission.FULL_ACCESS,
        'user-1'
      );
    });
  });
});
