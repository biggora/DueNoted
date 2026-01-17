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
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
    mockEM.getReference.mockReturnValue({ id: 'user-1' });
    mockEM.create.mockImplementation((_, data) => data);
  });

  it('should return 200 on successful JSON import', async () => {
    mockHeaders.get.mockReturnValue('user-1');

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

    const formData = new FormData();
    formData.append('file', new Blob([jsonData], { type: 'application/json' }), 'data.json');
    formData.append('type', 'json');

    const request = new Request('http://localhost/api/import', {
      method: 'POST',
      body: formData,
    });

    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Import successful');
    expect(mockEM.commit).toHaveBeenCalled();
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const formData = new FormData();
    formData.append('file', new Blob(['test'], { type: 'text/csv' }), 'data.csv');
    formData.append('type', 'csv-subscriptions');

    const request = new Request('http://localhost/api/import', {
      method: 'POST',
      body: formData,
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return 400 when no file is uploaded', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const formData = new FormData();
    formData.append('type', 'json');

    const request = new Request('http://localhost/api/import', {
      method: 'POST',
      body: formData,
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });

  it('should return 400 when no type is specified', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const formData = new FormData();
    formData.append('file', new Blob(['test'], { type: 'application/json' }), 'data.json');

    const request = new Request('http://localhost/api/import', {
      method: 'POST',
      body: formData,
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });

  it('should return 400 for invalid JSON format', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const formData = new FormData();
    formData.append(
      'file',
      new Blob(['{ invalid json }'], { type: 'application/json' }),
      'data.json'
    );
    formData.append('type', 'json');

    const request = new Request('http://localhost/api/import', {
      method: 'POST',
      body: formData,
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });

  it('should return 400 for unsupported import type', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const formData = new FormData();
    formData.append('file', new Blob(['test'], { type: 'text/plain' }), 'data.txt');
    formData.append('type', 'unsupported');

    const request = new Request('http://localhost/api/import', {
      method: 'POST',
      body: formData,
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });
});
