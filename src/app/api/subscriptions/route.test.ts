import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { calculateNextBillingDate } from '@/lib/billing';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));
vi.mock('@/lib/billing', () => ({
  calculateNextBillingDate: vi.fn(() => new Date('2026-02-17T00:00:00.000Z')),
}));

describe('/api/subscriptions', () => {
  const mockEM = {
    findAndCount: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    getReference: vi.fn((entity, id) => ({ entity, id })),
    persist: vi.fn(),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEM.persist.mockReturnValue({
      flush: mockEM.flush,
    });
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('GET', () => {
    it('should return list of subscriptions and expose unknown amounts as null', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
      });
      mockEM.findAndCount.mockResolvedValue([
        [{ id: 'sub-1', name: 'Netflix', amount: 0, amountUnknown: true }],
        1,
      ]);

      const request = new Request('http://localhost/api/subscriptions');
      const response = await GET(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(1);
      expect(data.data[0].amount).toBeNull();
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
    it('should dry-run an unknown-amount subscription without persisting', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
      });

      const request = new Request('http://localhost/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          name: 'JetBrains',
          amount: null,
          amountUnknown: true,
          currency: 'EUR',
          billingCycle: 'yearly',
          billingDate: '2027-07-03',
          source: 'gmail',
          messageIds: ['abc123'],
          dryRun: true,
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.dryRun).toBe(true);
      expect(data.created).toBe(true);
      expect(data.data.amount).toBeNull();
      expect(data.data.amountUnknown).toBe(true);
      expect(data.data.nextBillingDate).toBe('2027-07-03T12:00:00.000Z');
      expect(data.data.notes).toContain('Agent metadata:');
      expect(mockEM.persist).not.toHaveBeenCalled();
      expect(mockEM.flush).not.toHaveBeenCalled();
      expect(calculateNextBillingDate).not.toHaveBeenCalled();
    });

    it('should respect an explicit nextBillingDate when creating a subscription', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
      });
      mockEM.create.mockImplementation((_entity, data) => ({ id: 'new-id', ...data }));

      const request = new Request('http://localhost/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Spotify',
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          nextBillingDate: '2027-08-15T00:00:00.000Z',
          isActive: true,
          url: '',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.created).toBe(true);
      expect(data.data.nextBillingDate).toBe('2027-08-15T00:00:00.000Z');
      expect(data.data.startDate).toBe('2027-08-15T00:00:00.000Z');
      expect(mockEM.persist).toHaveBeenCalled();
      expect(mockEM.flush).toHaveBeenCalled();
      expect(calculateNextBillingDate).not.toHaveBeenCalled();
    });

    it('should preserve the billingDate calendar day in the API response', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
      });

      const request = new Request('http://localhost/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Figma',
          amount: null,
          amountUnknown: true,
          currency: 'USD',
          billingCycle: 'monthly',
          billingDate: '2027-07-03',
          dryRun: true,
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.nextBillingDate).toContain('2027-07-03');
      expect(data.data.startDate).toContain('2027-07-03');
    });

    it('should upsert an existing subscription instead of creating a duplicate', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
      });
      mockEM.find.mockResolvedValue([
        {
          id: 'sub-1',
          name: 'spotify',
          amount: 5,
          amountUnknown: false,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: new Date('2026-01-01T00:00:00.000Z'),
          nextBillingDate: new Date('2026-02-01T00:00:00.000Z'),
          isActive: true,
          isArchived: false,
        },
      ]);

      const request = new Request('http://localhost/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Spotify',
          amount: 12.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: '2027-01-01T00:00:00.000Z',
          upsert: true,
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.created).toBe(false);
      expect(data.data.id).toBe('sub-1');
      expect(data.data.amount).toBe(12.99);
      expect(mockEM.find).toHaveBeenCalledWith(SubscriptionEntity, {
        user: 'user-1',
        isArchived: false,
      });
      expect(mockEM.persist).not.toHaveBeenCalled();
      expect(mockEM.flush).toHaveBeenCalled();
    });

    describe('upsert scope enforcement', () => {
      const existing = () => ({
        id: 'sub-1',
        name: 'spotify',
        amount: 5,
        amountUnknown: false,
        currency: 'USD',
        billingCycle: 'monthly',
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        nextBillingDate: new Date('2026-02-01T00:00:00.000Z'),
        isActive: true,
        isArchived: false,
      });

      const useApiKey = (permission: ApiKeyPermission) => {
        (headers as Mock).mockResolvedValue({
          get: vi.fn((name: string) => (name === 'x-api-key' ? 'sk_testkey' : null)),
        });
        (validateApiKey as Mock).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
      };

      const upsertRequest = () =>
        new Request('http://localhost/api/subscriptions', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Spotify',
            amount: 12.99,
            currency: 'USD',
            billingCycle: 'monthly',
            startDate: '2027-01-01T00:00:00.000Z',
            upsert: true,
          }),
        });

      it('rejects a sync key upserting over an existing subscription', async () => {
        useApiKey(ApiKeyPermission.SYNC);
        const row = existing();
        mockEM.find.mockResolvedValue([row]);

        const response = await POST(upsertRequest(), { params: Promise.resolve({}) });
        const data = await response.json();

        expect(response.status).toBe(403);
        expect(data.message).toContain('missing scope: subscriptions:update');
        expect(mockEM.flush).not.toHaveBeenCalled();
        expect(row.amount).toBe(5);
      });

      it('lets a sync key upsert when nothing matches (create)', async () => {
        useApiKey(ApiKeyPermission.SYNC);
        mockEM.find.mockResolvedValue([]);
        mockEM.create.mockImplementation((_entity, data) => ({ id: 'sub-new', ...data }));

        const response = await POST(upsertRequest(), { params: Promise.resolve({}) });
        const data = await response.json();

        expect(response.status).toBe(201);
        expect(data.created).toBe(true);
        expect(mockEM.flush).toHaveBeenCalled();
      });

      it('lets a full-access key upsert over an existing subscription', async () => {
        useApiKey(ApiKeyPermission.FULL_ACCESS);
        mockEM.find.mockResolvedValue([existing()]);

        const response = await POST(upsertRequest(), { params: Promise.resolve({}) });
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.created).toBe(false);
        expect(data.data.amount).toBe(12.99);
        expect(mockEM.flush).toHaveBeenCalled();
      });

      it('lets a JWT user upsert over an existing subscription', async () => {
        (headers as Mock).mockResolvedValue({
          get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
        });
        mockEM.find.mockResolvedValue([existing()]);

        const response = await POST(upsertRequest(), { params: Promise.resolve({}) });
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.created).toBe(false);
        expect(mockEM.flush).toHaveBeenCalled();
      });
    });

    it('should reject a categoryId owned by another user (IDOR)', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
      });
      mockEM.findOne.mockResolvedValue({
        id: '550e8400-e29b-41d4-a716-446655440000',
        isSystem: false,
        user: { id: 'other-user' },
      });

      const request = new Request('http://localhost/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Spotify',
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: '2027-01-01T00:00:00.000Z',
          categoryId: '550e8400-e29b-41d4-a716-446655440000',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(403);
      expect(mockEM.flush).not.toHaveBeenCalled();
    });

    it('should reject a categoryId that does not exist', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
      });
      mockEM.findOne.mockResolvedValue(null);

      const request = new Request('http://localhost/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Spotify',
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: '2027-01-01T00:00:00.000Z',
          categoryId: '550e8400-e29b-41d4-a716-446655440000',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(404);
    });

    it('should accept a system category', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((name: string) => (name === 'x-user-id' ? 'user-1' : null)),
      });
      mockEM.findOne.mockResolvedValue({
        id: '550e8400-e29b-41d4-a716-446655440000',
        isSystem: true,
        user: undefined,
      });
      mockEM.create.mockImplementation((_entity, data) => ({ id: 'new-id', ...data }));

      const request = new Request('http://localhost/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Spotify',
          amount: 9.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: '2027-01-01T00:00:00.000Z',
          categoryId: '550e8400-e29b-41d4-a716-446655440000',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(201);
      expect(mockEM.flush).toHaveBeenCalled();
    });
  });
});
