import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, PATCH, DELETE } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');
vi.mock('@/lib/password', () => ({
  hashPassword: vi.fn(() => 'new-hashed-password'),
}));

describe('/api/users/[id]', () => {
  const mockFlush = vi.fn();
  const mockPersist = vi.fn(() => ({ flush: mockFlush }));
  const mockRemove = vi.fn(() => ({ flush: mockFlush }));
  const mockEM = {
    findOne: vi.fn(),
    persist: mockPersist,
    remove: mockRemove,
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  describe('GET /api/users/[id]', () => {
    it('should return 200 and user data for admin', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });

      const mockUser = {
        id: 'user-1',
        email: 'user@test.com',
        name: 'Test User',
      };
      mockEM.findOne.mockResolvedValue(mockUser);

      const request = new Request('http://localhost/api/users/user-1');
      const context = { params: Promise.resolve({ id: 'user-1' }) };

      const response = await GET(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toEqual(mockUser);
    });

    it('should return 401 when not admin', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'user-1';
        if (key === 'x-user-role') return 'user';
        return null;
      });

      const request = new Request('http://localhost/api/users/user-1');
      const context = { params: Promise.resolve({ id: 'user-1' }) };

      const response = await GET(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when user not found', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/users/nonexistent');
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await GET(request, context);

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/users/[id]', () => {
    it('should return 200 on successful update', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });

      const mockUser = {
        id: 'user-1',
        email: 'user@test.com',
        name: 'Test User',
        updatedAt: new Date(),
      };
      mockEM.findOne.mockResolvedValue(mockUser);

      const request = new Request('http://localhost/api/users/user-1', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated User' }),
      });
      const context = { params: Promise.resolve({ id: 'user-1' }) };

      const response = await PATCH(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockEM.persist).toHaveBeenCalled();
      expect(mockFlush).toHaveBeenCalled();
    });

    it('should return 401 when not admin', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'user-1';
        if (key === 'x-user-role') return 'user';
        return null;
      });

      const request = new Request('http://localhost/api/users/user-1', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated' }),
      });
      const context = { params: Promise.resolve({ id: 'user-1' }) };

      const response = await PATCH(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when user not found', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/users/nonexistent', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated' }),
      });
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await PATCH(request, context);

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/users/[id]', () => {
    it('should return 200 on successful delete', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });

      const mockUser = {
        id: 'user-1',
        email: 'user@test.com',
        name: 'Test User',
      };
      mockEM.findOne.mockResolvedValue(mockUser);

      const request = new Request('http://localhost/api/users/user-1', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'user-1' }) };

      const response = await DELETE(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe('User deleted successfully');
      expect(mockEM.remove).toHaveBeenCalledWith(mockUser);
      expect(mockFlush).toHaveBeenCalled();
    });

    it('should return 401 when not admin', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'user-1';
        if (key === 'x-user-role') return 'user';
        return null;
      });

      const request = new Request('http://localhost/api/users/user-1', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'user-1' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when user not found', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/users/nonexistent', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(404);
    });
  });
});
