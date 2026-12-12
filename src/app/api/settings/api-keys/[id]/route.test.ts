import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { DELETE } from './route';
import { getEM } from '@/lib/db';
import { validateApiKey } from '@/lib/api-key';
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

const callDelete = () =>
  DELETE(new Request('http://localhost', { method: 'DELETE' }), {
    params: Promise.resolve({ id: 'key-1' }),
  });

describe('/api/settings/api-keys/[id]', () => {
  const mockRemoveFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    remove: vi.fn(() => ({ flush: mockRemoveFlush })),
  };
  const mockApiKey = { id: 'key-1', user: { id: 'user-1' } };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    mockEM.findOne.mockResolvedValue(mockApiKey);
  });

  describe.each(Object.values(ApiKeyPermission))('authenticated with %s API key', (permission) => {
    it('DELETE returns 403 and does not remove the key', async () => {
      mockHeaders({ 'x-api-key': 'sk_testkey' });
      (validateApiKey as Mock).mockResolvedValue({ userId: 'user-1', role: 'user', permission });

      const response = await callDelete();

      expect(response.status).toBe(403);
      expect(mockEM.remove).not.toHaveBeenCalled();
    });
  });

  describe('authenticated with JWT session', () => {
    beforeEach(() => {
      mockHeaders({ 'x-user-id': 'user-1', 'x-user-role': 'user' });
    });

    it('DELETE returns 200 for an own key', async () => {
      const response = await callDelete();

      expect(response.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockApiKey);
      expect(mockRemoveFlush).toHaveBeenCalled();
    });

    it("DELETE returns 403 for someone else's key", async () => {
      mockEM.findOne.mockResolvedValue({ id: 'key-1', user: { id: 'user-2' } });

      const response = await callDelete();

      expect(response.status).toBe(403);
      expect(mockEM.remove).not.toHaveBeenCalled();
    });

    it('DELETE returns 404 when the key is missing', async () => {
      mockEM.findOne.mockResolvedValue(null);

      const response = await callDelete();

      expect(response.status).toBe(404);
    });
  });
});
