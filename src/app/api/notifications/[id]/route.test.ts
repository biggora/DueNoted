import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { DELETE } from './route';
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

describe('DELETE /api/notifications/[id]', () => {
  const mockEM = {
    findOne: vi.fn(),
    remove: vi.fn(),
  };
  const mockFlush = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    mockEM.remove.mockReturnValue({ flush: mockFlush });
  });

  const call = () =>
    DELETE(new Request('http://localhost/api/notifications/n-1', { method: 'DELETE' }), {
      params: Promise.resolve({ id: 'n-1' }),
    });

  it('deletes the notification for a JWT user', async () => {
    mockHeaders({ 'x-user-id': 'user-1' });
    mockEM.findOne.mockResolvedValue({ id: 'n-1' });

    const response = await call();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.message).toBe('Notification deleted');
    expect(mockFlush).toHaveBeenCalled();
  });

  it('returns 404 when the notification does not exist', async () => {
    mockHeaders({ 'x-user-id': 'user-1' });
    mockEM.findOne.mockResolvedValue(null);

    const response = await call();

    expect(response.status).toBe(404);
  });

  it('allows a full-access API key', async () => {
    useApiKey(ApiKeyPermission.FULL_ACCESS);
    mockEM.findOne.mockResolvedValue({ id: 'n-1' });

    const response = await call();

    expect(response.status).toBe(200);
    expect(mockEM.findOne).toHaveBeenCalledWith(expect.anything(), { id: 'n-1', user: 'user-1' });
  });

  it.each([ApiKeyPermission.READ_ONLY, ApiKeyPermission.SYNC])(
    'returns 403 for a %s API key',
    async (permission) => {
      useApiKey(permission);

      const response = await call();

      expect(response.status).toBe(403);
      expect(mockEM.remove).not.toHaveBeenCalled();
    }
  );

  it('returns 401 when not authenticated', async () => {
    mockHeaders({});

    const response = await call();

    expect(response.status).toBe(401);
  });
});
