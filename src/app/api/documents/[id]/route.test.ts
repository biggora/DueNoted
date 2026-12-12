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

describe('/api/documents/[id]', () => {
  const mockDeleteFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
    nativeDelete: vi.fn(),
    remove: vi.fn(() => ({ flush: mockDeleteFlush })),
  };

  const mockDocument = {
    id: 'doc-1',
    name: 'Passport',
    user: 'user-1',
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
    it('should return document if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(mockDocument);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'doc-1' }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.id).toBe('doc-1');
    });

    it('should return 404 if not found', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(null);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'non-existent' }),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH', () => {
    it('should update document if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      const docInstance = { ...mockDocument };
      mockEM.findOne.mockResolvedValue(docInstance);

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated Passport' }),
      });

      const response = await PATCH(request, { params: Promise.resolve({ id: 'doc-1' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.name).toBe('Updated Passport');
      expect(mockEM.flush).toHaveBeenCalled();
    });
  });

  describe('DELETE', () => {
    it('should delete document if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(mockDocument);

      const response = await DELETE(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'doc-1' }),
      });

      expect(response.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockDocument);
      expect(mockDeleteFlush).toHaveBeenCalled();
    });
  });
  describe('API key auth', () => {
    const ctx = { params: Promise.resolve({ id: 'doc-1' }) };
    const patchRequest = () =>
      new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated Passport' }),
      });

    it('should return 401 without auth', async () => {
      asAnonymous();
      const response = await GET(new Request('http://localhost'), ctx);
      expect(response.status).toBe(401);
    });

    it('should let a read-only key read', async () => {
      asApiKey(ApiKeyPermission.READ_ONLY);
      mockEM.findOne.mockResolvedValue(mockDocument);
      const response = await GET(new Request('http://localhost'), ctx);
      expect(response.status).toBe(200);
    });

    it('should return 403 for a read-only key on PATCH and DELETE', async () => {
      asApiKey(ApiKeyPermission.READ_ONLY);
      const patchRes = await PATCH(patchRequest(), ctx);
      const deleteRes = await DELETE(new Request('http://localhost'), ctx);
      expect(patchRes.status).toBe(403);
      expect(deleteRes.status).toBe(403);
      expect(mockEM.findOne).not.toHaveBeenCalled();
    });

    it('should return 403 with exact scope messages for a sync key', async () => {
      asApiKey(ApiKeyPermission.SYNC);
      const patchRes = await PATCH(patchRequest(), ctx);
      const deleteRes = await DELETE(new Request('http://localhost'), ctx);
      expect(patchRes.status).toBe(403);
      expect((await patchRes.json()).message).toBe('missing scope: documents:update');
      expect(deleteRes.status).toBe(403);
      expect((await deleteRes.json()).message).toBe('missing scope: documents:delete');
      expect(mockEM.findOne).not.toHaveBeenCalled();
    });

    it('should let a full-access key update and delete its own document', async () => {
      asApiKey(ApiKeyPermission.FULL_ACCESS);
      mockEM.findOne.mockResolvedValue({ ...mockDocument });
      const patchRes = await PATCH(patchRequest(), ctx);
      expect(patchRes.status).toBe(200);
      expect(mockEM.findOne).toHaveBeenCalledWith(expect.anything(), {
        id: 'doc-1',
        user: 'user-1',
      });

      mockEM.findOne.mockResolvedValue(mockDocument);
      const deleteRes = await DELETE(new Request('http://localhost'), ctx);
      expect(deleteRes.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockDocument);
    });
  });
});
