import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, PATCH, DELETE } from './route';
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

describe('/api/subscriptions/[id]', () => {
  const mockHeadersGet = vi.fn();
  const mockDeleteFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
    nativeDelete: vi.fn(),
    remove: vi.fn(() => ({ flush: mockDeleteFlush })),
  };

  const mockSubscription = {
    id: 'sub-1',
    name: 'Netflix',
    user: { id: 'user-1' },
    startDate: new Date(),
    billingCycle: 'monthly',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as Mock).mockResolvedValue({ get: mockHeadersGet });
  });

  const setHeaders = (values: Record<string, string | null>) => {
    mockHeadersGet.mockImplementation((name: string) => values[name] ?? null);
  };

  describe('GET', () => {
    it('should return subscription if owner', async () => {
      setHeaders({ 'x-user-id': 'user-1' });
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'sub-1' }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.id).toBe('sub-1');
    });

    it('should return 403 if not owner', async () => {
      setHeaders({ 'x-user-id': 'user-2' });
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'sub-1' }),
      });

      expect(response.status).toBe(403);
    });

    it('should return 404 if not found', async () => {
      setHeaders({ 'x-user-id': 'user-1' });
      mockEM.findOne.mockResolvedValue(null);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'non-existent' }),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH', () => {
    it('should update subscription if owner', async () => {
      setHeaders({ 'x-user-id': 'user-1' });
      const subInstance = { ...mockSubscription };
      mockEM.findOne.mockResolvedValue(subInstance);

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated Netflix' }),
      });

      const response = await PATCH(request, { params: Promise.resolve({ id: 'sub-1' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.name).toBe('Updated Netflix');
      expect(mockEM.flush).toHaveBeenCalled();
    });

    it('should return 403 with exact scope message for sync API key', async () => {
      setHeaders({ 'x-api-key': 'sk_sync' });
      vi.mocked(validateApiKey).mockResolvedValue({
        userId: 'user-1',
        role: 'user',
        permission: ApiKeyPermission.SYNC,
      });

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated Netflix' }),
      });

      const response = await PATCH(request, { params: Promise.resolve({ id: 'sub-1' }) });
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.message).toBe('missing scope: subscriptions:update');
      expect(data.code).toBe('FORBIDDEN_ERROR');
      expect(mockEM.findOne).not.toHaveBeenCalled();
    });
  });

  describe('DELETE', () => {
    it('should delete subscription if owner', async () => {
      setHeaders({ 'x-user-id': 'user-1' });
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const response = await DELETE(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'sub-1' }),
      });

      expect(response.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockSubscription);
      expect(mockDeleteFlush).toHaveBeenCalled();
    });

    it('should return 403 with exact delete scope message for sync API key', async () => {
      setHeaders({ 'x-api-key': 'sk_sync' });
      vi.mocked(validateApiKey).mockResolvedValue({
        userId: 'user-1',
        role: 'user',
        permission: ApiKeyPermission.SYNC,
      });

      const response = await DELETE(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'sub-1' }),
      });
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.message).toBe('missing scope: subscriptions:delete');
      expect(data.code).toBe('FORBIDDEN_ERROR');
      expect(mockEM.findOne).not.toHaveBeenCalled();
    });

    it('should allow full-access API key to delete', async () => {
      setHeaders({ 'x-api-key': 'sk_full' });
      vi.mocked(validateApiKey).mockResolvedValue({
        userId: 'user-1',
        role: 'user',
        permission: ApiKeyPermission.FULL_ACCESS,
      });
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const response = await DELETE(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'sub-1' }),
      });

      expect(response.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockSubscription);
      expect(mockDeleteFlush).toHaveBeenCalled();
    });
  });
});
