import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { SubscriptionEntity } from '@/entities/Subscription.entity';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));
vi.mock('@/lib/billing', () => ({
  calculateNextBillingDate: vi.fn(() => new Date('2026-02-17T00:00:00Z')),
}));

describe('/api/subscriptions', () => {
  const mockEM = {
    findAndCount: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('GET', () => {
    it('should return list of subscriptions', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findAndCount.mockResolvedValue([[{ id: 'sub-1', name: 'Netflix' }], 1]);

      const request = new Request('http://localhost/api/subscriptions');
      const response = await GET(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(1);
      expect(mockEM.findAndCount).toHaveBeenCalledWith(
        SubscriptionEntity,
        expect.any(Object),
        expect.any(Object)
      );
    });

    it('should return 401 if unauthorized', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue(null),
      });

      const request = new Request('http://localhost/api/subscriptions');
      const response = await GET(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });
  });

  describe('POST', () => {
    it('should create a new subscription', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue({ id: 'user-1', defaultReminderDays: [1] });
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-id', ...data }));

      const request = new Request('http://localhost/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Spotify',
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: '2026-01-01T00:00:00Z',
          isActive: true,
          url: '',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.name).toBe('Spotify');
      expect(mockEM.persist).toHaveBeenCalled();
      expect(mockEM.flush).toHaveBeenCalled();
    });
  });
});
