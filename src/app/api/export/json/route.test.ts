import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('GET /api/export/json', () => {
  const mockEM = {
    find: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should export user data as JSON', async () => {
    (headers as Mock).mockResolvedValue({
      get: vi.fn().mockReturnValue('user-1'),
    });

    mockEM.find.mockResolvedValue([]); // Mocking all 4 finds to return empty array

    const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
    const content = await response.text();
    const data = JSON.parse(content);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(data).toHaveProperty('version', '1.0');
    expect(data).toHaveProperty('subscriptions');
    expect(mockEM.find).toHaveBeenCalledTimes(4);
  });
});
