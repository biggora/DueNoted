import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers');

describe('POST /api/import', () => {
  const mockEM = {
    findOne: vi.fn(),
    create: vi.fn(),
    getReference: vi.fn(),
    persist: vi.fn(),
    flush: vi.fn(),
    begin: vi.fn(),
    commit: vi.fn(),
    rollback: vi.fn(),
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as Mock).mockResolvedValue(mockHeaders);
    mockEM.getReference.mockReturnValue({ id: 'user-1' });
    mockEM.create.mockImplementation((_, data) => data);
    mockEM.begin.mockResolvedValue(undefined);
    mockEM.commit.mockResolvedValue(undefined);
    mockEM.rollback.mockResolvedValue(undefined);
    mockEM.flush.mockResolvedValue(undefined);
  });

  const createMockRequest = (
    fileContent: string | null,
    type: string | null,
    userId: string | null = 'user-1'
  ) => {
    mockHeaders.get.mockReturnValue(userId);
    return {
      headers: new Headers(userId ? { 'x-user-id': userId } : {}),
      formData: async () => ({
        get: (key: string) => {
          if (key === 'file') {
            if (fileContent === null) return null;
            const blob = new Blob([fileContent], { type: 'application/json' });
            Object.defineProperty(blob, 'text', {
              value: async () => fileContent,
              writable: true,
            });
            return blob as unknown as File;
          }
          if (key === 'type') return type;
          return null;
        },
      }),
    } as unknown as Request;
  };

  it('should return 200 on successful JSON import', async () => {
    const jsonData = JSON.stringify({
      version: '1.0',
      subscriptions: [
        {
          name: 'Netflix',
          amount: 15.99,
          currency: 'USD',
          billingCycle: 'monthly',
        },
      ],
    });

    const request = createMockRequest(jsonData, 'json');
    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Import successful');
    expect(mockEM.commit).toHaveBeenCalled();
  });

  it('should return 401 when not authenticated', async () => {
    const request = createMockRequest('test', 'csv-subscriptions', null);
    const response = await POST(request, { params: Promise.resolve({}) });
    expect(response.status).toBe(401);
  });

  it('should return 400 when no file is uploaded', async () => {
    const request = createMockRequest(null, 'json');
    const response = await POST(request, { params: Promise.resolve({}) });
    expect(response.status).toBe(400);
  });

  it('should return 400 when no type is specified', async () => {
    const request = createMockRequest('test', null);
    const response = await POST(request, { params: Promise.resolve({}) });
    expect(response.status).toBe(400);
  });

  it('should return 400 for invalid JSON format', async () => {
    const request = createMockRequest('{ invalid json }', 'json');
    const response = await POST(request, { params: Promise.resolve({}) });
    expect(response.status).toBe(400);
  });

  it('should return 400 for unsupported import type', async () => {
    const request = createMockRequest('test', 'unsupported');
    const response = await POST(request, { params: Promise.resolve({}) });
    expect(response.status).toBe(400);
  });

  it('should skip invalid subscription rows and report a summary', async () => {
    const jsonData = JSON.stringify({
      version: '1.0',
      subscriptions: [
        {
          name: 'Netflix',
          amount: 15.99,
          currency: 'USD',
          billingCycle: 'monthly',
          startDate: '2026-01-01',
        },
        {
          // Missing required name and a date source -> should be skipped
          amount: 5,
          currency: 'USD',
          billingCycle: 'monthly',
        },
      ],
    });

    const request = createMockRequest(jsonData, 'json');
    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.imported).toBe(1);
    expect(data.skipped).toBe(1);
    expect(mockEM.commit).toHaveBeenCalled();
  });

  it('should skip CSV subscription rows with invalid dates', async () => {
    const csv = [
      'Name,Amount,Currency,Billing Cycle,Start Date,Next Billing Date,Active',
      'Good,9.99,USD,monthly,2026-01-01,2026-02-01,true',
      'BadDate,9.99,USD,monthly,not-a-date,also-bad,true',
    ].join('\n');

    const request = createMockRequest(csv, 'csv-subscriptions');
    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.imported).toBe(1);
    expect(data.skipped).toBe(1);
  });

  describe('API key authentication', () => {
    const useApiKey = (permission: ApiKeyPermission) => {
      mockHeaders.get.mockImplementation((name: string) =>
        name === 'x-api-key' ? 'sk_testkey' : null
      );
      (validateApiKey as Mock).mockResolvedValue({ userId: 'user-1', role: 'user', permission });
    };

    const validJson = JSON.stringify({
      version: '1.0',
      subscriptions: [{ name: 'Netflix', amount: 15.99, currency: 'USD', billingCycle: 'monthly' }],
    });

    it.each([ApiKeyPermission.READ_ONLY, ApiKeyPermission.SYNC])(
      'returns 403 when a %s key imports',
      async (permission) => {
        const request = createMockRequest(validJson, 'json', null);
        useApiKey(permission);

        const response = await POST(request, { params: Promise.resolve({}) });

        expect(response.status).toBe(403);
        expect(mockEM.begin).not.toHaveBeenCalled();
      }
    );

    it('allows a full-access key to import', async () => {
      const request = createMockRequest(validJson, 'json', null);
      useApiKey(ApiKeyPermission.FULL_ACCESS);

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(200);
      expect(mockEM.commit).toHaveBeenCalled();
    });

    it('returns 401 when the API key is invalid', async () => {
      const request = createMockRequest(validJson, 'json', null);
      useApiKey(ApiKeyPermission.FULL_ACCESS);
      (validateApiKey as Mock).mockResolvedValue(null);

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });
  });
});
