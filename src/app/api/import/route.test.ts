import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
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
});
