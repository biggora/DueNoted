import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('GET /api/settings', () => {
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

  it('should return 200 and settings for admin users', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });

    const mockSettings = [
      { key: 'setting1', value: 'value1' },
      { key: 'setting2', value: 'value2' },
    ];
    mockEM.find.mockResolvedValue(mockSettings);

    const request = new Request('http://localhost/api/settings');

    const response = await GET(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toEqual(mockSettings);
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/settings');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return 401 when user is not admin', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'user-1';
      if (key === 'x-user-role') return 'user';
      return null;
    });

    const request = new Request('http://localhost/api/settings');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });
});
