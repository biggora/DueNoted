import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers');

describe('GET /api/export/csv', () => {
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

  it('should return CSV for subscriptions export', async () => {
    mockHeaders.get.mockReturnValue('user-1');
    const mockSubscriptions = [
      {
        name: 'Netflix',
        amount: 15.99,
        currency: 'USD',
        billingCycle: 'monthly',
        startDate: new Date('2024-01-01'),
        nextBillingDate: new Date('2024-02-01'),
        category: { name: 'Entertainment' },
        url: 'https://netflix.com',
        notes: 'Family plan',
        isActive: true,
      },
    ];
    mockEM.find.mockResolvedValue(mockSubscriptions);

    const request = new Request('http://localhost/api/export/csv?type=subscriptions');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/csv');
    expect(response.headers.get('Content-Disposition')).toContain('subscriptions');
  });

  it('should return CSV for documents export', async () => {
    mockHeaders.get.mockReturnValue('user-1');
    const mockDocuments = [
      {
        name: 'Passport',
        type: 'passport',
        documentNumber: 'AB123456',
        issueDate: new Date('2020-01-01'),
        expiryDate: new Date('2030-01-01'),
        issuingAuthority: 'US Govt',
        notes: 'Primary ID',
      },
    ];
    mockEM.find.mockResolvedValue(mockDocuments);

    const request = new Request('http://localhost/api/export/csv?type=documents');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/csv');
    expect(response.headers.get('Content-Disposition')).toContain('documents');
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/export/csv?type=subscriptions');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return 400 for invalid export type', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const request = new Request('http://localhost/api/export/csv?type=invalid');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });

  it('should return 400 when type is missing', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const request = new Request('http://localhost/api/export/csv');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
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
      const response = await GET(
        new Request('http://localhost/api/export/csv?type=subscriptions'),
        { params: Promise.resolve({}) }
      );
      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toContain('text/csv');
    });

    it('returns 401 when the API key is invalid', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);
      (validateApiKey as Mock).mockResolvedValue(null);
      const response = await GET(
        new Request('http://localhost/api/export/csv?type=subscriptions'),
        { params: Promise.resolve({}) }
      );
      expect(response.status).toBe(401);
    });
  });
});
