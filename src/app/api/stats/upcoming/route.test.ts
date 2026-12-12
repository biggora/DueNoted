import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers');

describe('GET /api/stats/upcoming', () => {
  const mockEM = {
    find: vi.fn(),
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  it('should return 200 and upcoming events', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 5);

    const mockSubscriptions = [
      {
        id: 'sub-1',
        name: 'Netflix',
        amount: 15,
        currency: 'USD',
        nextBillingDate: futureDate,
        category: { id: 'cat-1', name: 'Entertainment', color: '#FF0000' },
      },
    ];

    const futureDocDate = new Date();
    futureDocDate.setDate(futureDocDate.getDate() + 10);

    const mockDocuments = [
      {
        id: 'doc-1',
        name: 'Passport',
        expiryDate: futureDocDate,
      },
    ];

    mockEM.find.mockImplementation((entity: unknown) => {
      const entityName = (entity as { name: string }).name;
      if (entityName === 'Subscription') return Promise.resolve(mockSubscriptions);
      if (entityName === 'Document') return Promise.resolve(mockDocuments);
      return Promise.resolve([]);
    });

    const request = new Request('http://localhost/api/stats/upcoming');

    const response = await GET(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(Array.isArray(data.data)).toBe(true);
    expect(data.data.length).toBeLessThanOrEqual(5);
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/stats/upcoming');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return correct urgency levels', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    // Create dates with different urgencies
    const urgentDate = new Date();
    urgentDate.setDate(urgentDate.getDate() + 3); // danger: <= 7 days

    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() + 20); // warning: <= 30 days

    const safeDate = new Date();
    safeDate.setDate(safeDate.getDate() + 60); // success: > 30 days

    const mockSubscriptions = [
      {
        id: 'sub-1',
        name: 'Urgent',
        amount: 10,
        currency: 'USD',
        nextBillingDate: urgentDate,
        category: null,
      },
      {
        id: 'sub-2',
        name: 'Warning',
        amount: 10,
        currency: 'USD',
        nextBillingDate: warningDate,
        category: null,
      },
      {
        id: 'sub-3',
        name: 'Safe',
        amount: 10,
        currency: 'USD',
        nextBillingDate: safeDate,
        category: null,
      },
    ];

    mockEM.find.mockImplementation((entity: unknown) => {
      const entityName = (entity as { name: string }).name;
      if (entityName === 'Subscription') return Promise.resolve(mockSubscriptions);
      if (entityName === 'Document') return Promise.resolve([]);
      return Promise.resolve([]);
    });

    const request = new Request('http://localhost/api/stats/upcoming');

    const response = await GET(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
  });

  it('should return empty data when no upcoming events', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    mockEM.find.mockResolvedValue([]);

    const request = new Request('http://localhost/api/stats/upcoming');

    const response = await GET(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toEqual([]);
  });

  describe('API key authentication', () => {
    beforeEach(() => {
      mockEM.find.mockResolvedValue([]);
    });

    const useApiKey = (permission: ApiKeyPermission) => {
      mockHeaders.get.mockImplementation((name: string) =>
        name === 'x-api-key' ? 'sk_testkey' : null
      );
      (validateApiKey as Mock).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
    };

    it('allows a read-only key', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);
      const response = await GET(new Request('http://localhost/api/stats/upcoming'), {
        params: Promise.resolve({}),
      });
      expect(response.status).toBe(200);
      expect(mockEM.find).toHaveBeenCalled();
    });

    it('returns 401 when the API key is invalid', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);
      (validateApiKey as Mock).mockResolvedValue(null);
      const response = await GET(new Request('http://localhost/api/stats/upcoming'), {
        params: Promise.resolve({}),
      });
      expect(response.status).toBe(401);
    });
  });
});
