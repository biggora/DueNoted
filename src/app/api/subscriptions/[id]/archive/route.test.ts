import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST, DELETE } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('/api/subscriptions/[id]/archive', () => {
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  describe('POST /api/subscriptions/[id]/archive', () => {
    it('should return 200 on successful archive', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      const mockSubscription = {
        id: 'sub-1',
        name: 'Netflix',
        user: { id: 'user-1' },
        isArchived: false,
        isActive: true,
        updatedAt: new Date(),
      };
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const request = new Request('http://localhost/api/subscriptions/sub-1/archive', {
        method: 'POST',
      });
      const context = { params: Promise.resolve({ id: 'sub-1' }) };

      const response = await POST(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe('Subscription archived successfully');
      expect(mockSubscription.isArchived).toBe(true);
      expect(mockSubscription.isActive).toBe(false);
      expect(mockEM.flush).toHaveBeenCalled();
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/subscriptions/sub-1/archive', {
        method: 'POST',
      });
      const context = { params: Promise.resolve({ id: 'sub-1' }) };

      const response = await POST(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when subscription not found', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/subscriptions/nonexistent/archive', {
        method: 'POST',
      });
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await POST(request, context);

      expect(response.status).toBe(404);
    });

    it('should return 403 when user does not own subscription', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      const mockSubscription = {
        id: 'sub-1',
        name: 'Netflix',
        user: { id: 'user-2' }, // Different user
      };
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const request = new Request('http://localhost/api/subscriptions/sub-1/archive', {
        method: 'POST',
      });
      const context = { params: Promise.resolve({ id: 'sub-1' }) };

      const response = await POST(request, context);

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/subscriptions/[id]/archive', () => {
    it('should return 200 on successful restore', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      const mockSubscription = {
        id: 'sub-1',
        name: 'Netflix',
        user: { id: 'user-1' },
        isArchived: true,
        isActive: false,
        archivedAt: new Date(),
        updatedAt: new Date(),
      };
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const request = new Request('http://localhost/api/subscriptions/sub-1/archive', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'sub-1' }) };

      const response = await DELETE(request, context);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toBe('Subscription restored successfully');
      expect(mockSubscription.isArchived).toBe(false);
      expect(mockSubscription.isActive).toBe(true);
      expect(mockEM.flush).toHaveBeenCalled();
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/subscriptions/sub-1/archive', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'sub-1' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(401);
    });

    it('should return 404 when subscription not found', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/subscriptions/nonexistent/archive', {
        method: 'DELETE',
      });
      const context = { params: Promise.resolve({ id: 'nonexistent' }) };

      const response = await DELETE(request, context);

      expect(response.status).toBe(404);
    });
  });
});
