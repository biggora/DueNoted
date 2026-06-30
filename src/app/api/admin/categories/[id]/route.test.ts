import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { PATCH, DELETE } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('/api/admin/categories/[id]', () => {
  const mockDeleteFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
    remove: vi.fn(() => ({ flush: mockDeleteFlush })),
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  describe('PATCH /api/admin/categories/[id]', () => {
    it('should return 200 on successful system category update', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });

      const mockCategory = {
        id: 'cat-1',
        name: 'Entertainment',
        color: '#FF0000',
        isSystem: true,
        updatedAt: new Date(),
      };
      mockEM.findOne.mockResolvedValue(mockCategory);

      const request = new Request('http://localhost/api/admin/categories/cat-1', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated Entertainment' }),
      });
      const context = { params: Promise.resolve({ id: 'cat-1' }) };

      const response = await PATCH(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockEM.persist).toHaveBeenCalled();
      expect(mockEM.flush).toHaveBeenCalled();
    });

    it('should return 401 when not admin', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'user-1';
        if (key === 'x-user-role') return 'user';
        return null;
      });

      const request = new Request('http://localhost/api/admin/categories/cat-1', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated' }),
      });
      const context = { params: Promise.resolve({ id: 'cat-1' }) };

      const response = await PATCH(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when category not found', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/admin/categories/nonexistent', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated' }),
      });
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await PATCH(request, context);

      expect(response.status).toBe(404);
    });

    it('should return 401 when trying to edit non-system category', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });

      const mockCategory = {
        id: 'cat-1',
        name: 'User Category',
        isSystem: false, // Not a system category
      };
      mockEM.findOne.mockResolvedValue(mockCategory);

      const request = new Request('http://localhost/api/admin/categories/cat-1', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated' }),
      });
      const context = { params: Promise.resolve({ id: 'cat-1' }) };

      const response = await PATCH(request, context);

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/admin/categories/[id]', () => {
    it('should return 200 on successful system category delete', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });

      const mockCategory = {
        id: 'cat-1',
        name: 'Entertainment',
        isSystem: true,
      };
      mockEM.findOne.mockResolvedValue(mockCategory);

      const request = new Request('http://localhost/api/admin/categories/cat-1', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'cat-1' }) };

      const response = await DELETE(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe('System category deleted successfully');
      expect(mockEM.remove).toHaveBeenCalledWith(mockCategory);
      expect(mockDeleteFlush).toHaveBeenCalled();
    });

    it('should return 401 when not admin', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'user-1';
        if (key === 'x-user-role') return 'user';
        return null;
      });

      const request = new Request('http://localhost/api/admin/categories/cat-1', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'cat-1' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when category not found', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/admin/categories/nonexistent', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(404);
    });

    it('should return 401 when trying to delete non-system category', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });

      const mockCategory = {
        id: 'cat-1',
        name: 'User Category',
        isSystem: false,
      };
      mockEM.findOne.mockResolvedValue(mockCategory);

      const request = new Request('http://localhost/api/admin/categories/cat-1', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'cat-1' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(401);
    });
  });
});
