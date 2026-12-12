import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('GET /api/export/json', () => {
  const mockEM = {
    find: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should export user data as JSON', async () => {
    (headers as Mock).mockResolvedValue({
      get: vi.fn().mockReturnValue('user-1'),
    });

    mockEM.find.mockResolvedValue([]); // Mocking all 4 finds to return empty array

    const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
    const content = await response.text();
    const data = JSON.parse(content);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(data).toHaveProperty('version', '1.0');
    expect(data).toHaveProperty('subscriptions');
    expect(mockEM.find).toHaveBeenCalledTimes(4);
  });

  describe('API key authentication', () => {
    beforeEach(() => {
      mockEM.find.mockResolvedValue([]);
    });

    const useApiKey = (permission: ApiKeyPermission) => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-api-key' ? 'sk_testkey' : null)),
      });
      (validateApiKey as Mock).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
    };

    it('allows a read-only key', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);
      const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('application/json');
    });

    it('returns 401 when the API key is invalid', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);
      (validateApiKey as Mock).mockResolvedValue(null);
      const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
      expect(response.status).toBe(401);
    });
  });
});
