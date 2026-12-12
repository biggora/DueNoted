import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

const mockHeaders = (values: Record<string, string>) => {
  (headers as Mock).mockResolvedValue({ get: vi.fn((key: string) => values[key] ?? null) });
};

const useApiKey = (permission: ApiKeyPermission) => {
  mockHeaders({ 'x-api-key': 'sk_testkey' });
  (validateApiKey as Mock).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
};

describe('POST /api/notifications/clear-all', () => {
  const mockEM = {
    nativeDelete: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    mockEM.nativeDelete.mockResolvedValue(3);
  });

  const call = () =>
    POST(new Request('http://localhost/api/notifications/clear-all', { method: 'POST' }), {
      params: Promise.resolve({}),
    });

  it('clears all notifications for a JWT user', async () => {
    mockHeaders({ 'x-user-id': 'user-1' });

    const response = await call();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.message).toBe('All notifications cleared');
    expect(mockEM.nativeDelete).toHaveBeenCalledWith(expect.anything(), { user: 'user-1' });
  });

  it('allows a full-access API key', async () => {
    useApiKey(ApiKeyPermission.FULL_ACCESS);

    const response = await call();

    expect(response.status).toBe(200);
    expect(mockEM.nativeDelete).toHaveBeenCalled();
  });

  it.each([ApiKeyPermission.READ_ONLY, ApiKeyPermission.SYNC])(
    'returns 403 for a %s API key',
    async (permission) => {
      useApiKey(permission);

      const response = await call();

      expect(response.status).toBe(403);
      expect(mockEM.nativeDelete).not.toHaveBeenCalled();
    }
  );

  it('returns 401 when not authenticated', async () => {
    mockHeaders({});

    const response = await call();

    expect(response.status).toBe(401);
  });
});
