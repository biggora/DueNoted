import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, PATCH, DELETE } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('/api/subscriptions/[id]', () => {
  const mockDeleteFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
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
  });

  describe('GET', () => {
    it('should return subscription if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'sub-1' }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.id).toBe('sub-1');
    });

    it('should return 403 if not owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-2'),
      });
      mockEM.findOne.mockResolvedValue(mockSubscription);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'sub-1' }),
      });

      expect(response.status).toBe(403);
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
    it('should update subscription if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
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
  });

  describe('DELETE', () => {
    it('should delete subscription if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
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
