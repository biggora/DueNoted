import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { PATCH, DELETE } from './route';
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

describe('/api/categories/[id]', () => {
  const mockDeleteFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
    remove: vi.fn(() => ({ flush: mockDeleteFlush })),
  };

  const mockCategory = {
    id: 'cat-1',
    name: 'Personal',
    isSystem: false,
    user: { id: 'user-1' },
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

  describe('PATCH', () => {
    it('should update category if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((key) => (key === 'x-user-id' ? 'user-1' : 'user')),
      });
      const catInstance = { ...mockCategory };
      mockEM.findOne.mockResolvedValue(catInstance);

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Work' }),
      });

      const response = await PATCH(request, { params: Promise.resolve({ id: 'cat-1' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.name).toBe('Work');
    });

    it('should throw 403 when updating system category as non-admin', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((key) => (key === 'x-user-id' ? 'user-1' : 'user')),
      });
      mockEM.findOne.mockResolvedValue({ ...mockCategory, isSystem: true });

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Broken' }),
      });

      const response = await PATCH(request, { params: Promise.resolve({ id: 'cat-1' }) });
      expect(response.status).toBe(403);
    });
  });

  describe('DELETE', () => {
    it('should delete category if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((key) => (key === 'x-user-id' ? 'user-1' : 'user')),
      });
      mockEM.findOne.mockResolvedValue(mockCategory);

      const response = await DELETE(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'cat-1' }),
      });
      expect(response.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockCategory);
      expect(mockDeleteFlush).toHaveBeenCalled();
    });
  });
  describe('JWT admin', () => {
    it('should let a JWT admin update a system category', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) =>
          name === 'x-user-id' ? 'admin-1' : name === 'x-user-role' ? 'admin' : null
        ),
      });
      mockEM.findOne.mockResolvedValue({ ...mockCategory, isSystem: true });

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Renamed' }),
      });
      const response = await PATCH(request, { params: Promise.resolve({ id: 'cat-1' }) });

      expect(response.status).toBe(200);
    });
  });

  describe('API key auth', () => {
    const ctx = { params: Promise.resolve({ id: 'cat-1' }) };
    const patchRequest = () =>
      new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Work' }),
      });

    it('should return 401 without auth', async () => {
      asAnonymous();
      const response = await PATCH(patchRequest(), ctx);
      expect(response.status).toBe(401);
    });

    it('should return 403 for read-only and sync keys on PATCH and DELETE', async () => {
      for (const permission of [ApiKeyPermission.READ_ONLY, ApiKeyPermission.SYNC]) {
        asApiKey(permission);
        const patchRes = await PATCH(patchRequest(), ctx);
        const deleteRes = await DELETE(new Request('http://localhost'), ctx);
        expect(patchRes.status).toBe(403);
        expect((await patchRes.json()).message).toBe('missing scope: categories:update');
        expect(deleteRes.status).toBe(403);
        expect((await deleteRes.json()).message).toBe('missing scope: categories:delete');
      }
      expect(mockEM.findOne).not.toHaveBeenCalled();
    });

    it('should let a full-access key update and delete its own category', async () => {
      asApiKey(ApiKeyPermission.FULL_ACCESS);
      mockEM.findOne.mockResolvedValue({ ...mockCategory });
      const patchRes = await PATCH(patchRequest(), ctx);
      expect(patchRes.status).toBe(200);

      mockEM.findOne.mockResolvedValue(mockCategory);
      const deleteRes = await DELETE(new Request('http://localhost'), ctx);
      expect(deleteRes.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockCategory);
    });

    it('should not grant admin privileges to a full-access key of an admin user', async () => {
      asApiKey(ApiKeyPermission.FULL_ACCESS, 'admin');
      mockEM.findOne.mockResolvedValue({ ...mockCategory, isSystem: true });
      const response = await PATCH(patchRequest(), ctx);
      const data = await response.json();
      expect(response.status).toBe(403);
      expect(data.message).toBe('Cannot modify system categories');
    });

    it('should not let an admin full-access key modify another user category', async () => {
      asApiKey(ApiKeyPermission.FULL_ACCESS, 'admin');
      mockEM.findOne.mockResolvedValue({ ...mockCategory, user: { id: 'user-2' } });
      const patchRes = await PATCH(patchRequest(), ctx);
      const deleteRes = await DELETE(new Request('http://localhost'), ctx);
      expect(patchRes.status).toBe(403);
      expect(deleteRes.status).toBe(403);
    });
  });
});
