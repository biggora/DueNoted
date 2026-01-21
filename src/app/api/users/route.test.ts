import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');
vi.mock('@/lib/password', () => ({
  hashPassword: vi.fn(() => 'hashed-password'),
}));

describe('/api/users', () => {
  const mockFlush = vi.fn();
  const mockPersist = vi.fn(() => ({ flush: mockFlush }));
  const mockEM = {
    findAndCount: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    persist: mockPersist,
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  describe('GET /api/users', () => {
    it('should return 200 and paginated users for admin', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });

      const mockUsers = [
        { id: 'user-1', email: 'user1@test.com', name: 'User 1' },
        { id: 'user-2', email: 'user2@test.com', name: 'User 2' },
      ];
      mockEM.findAndCount.mockResolvedValue([mockUsers, 2]);

      const request = new Request('http://localhost/api/users?page=1&limit=10');

      const response = await GET(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(2);
      expect(data.pagination.total).toBe(2);
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/users');

      const response = await GET(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });

    it('should return 401 when user is not admin', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'user-1';
        if (key === 'x-user-role') return 'user';
        return null;
      });

      const request = new Request('http://localhost/api/users');

      const response = await GET(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });

    it('should filter users by search query', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });
      mockEM.findAndCount.mockResolvedValue([[], 0]);

      const request = new Request('http://localhost/api/users?search=test');

      const response = await GET(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(200);
      expect(mockEM.findAndCount).toHaveBeenCalled();
    });
  });

  describe('POST /api/users', () => {
    it('should return 201 on successful user creation', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });
      mockEM.findOne.mockResolvedValue(null);
      const newUser = {
        id: 'new-user',
        email: 'new@test.com',
        name: 'New User',
        role: 'user',
      };
      mockEM.create.mockReturnValue(newUser);

      const request = new Request('http://localhost/api/users', {
        method: 'POST',
        body: JSON.stringify({
          email: 'new@test.com',
          password: 'password123',
          name: 'New User',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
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

      const request = new Request('http://localhost/api/users', {
        method: 'POST',
        body: JSON.stringify({
          email: 'new@test.com',
          password: 'password123',
          name: 'New User',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });

    it('should return 400 when user already exists', async () => {
      mockHeaders.get.mockImplementation((key: string) => {
        if (key === 'x-user-id') return 'admin-1';
        if (key === 'x-user-role') return 'admin';
        return null;
      });
      mockEM.findOne.mockResolvedValue({ id: 'existing', email: 'existing@test.com' });

      const request = new Request('http://localhost/api/users', {
        method: 'POST',
        body: JSON.stringify({
          email: 'existing@test.com',
          password: 'password123',
          name: 'Existing User',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(400);
    });
  });
});
