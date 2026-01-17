import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('GET /api/stats/by-category', () => {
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

  it('should return 200 and category statistics', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const mockCategories = [
      { id: 'cat-1', name: 'Entertainment', color: '#FF0000', icon: '🎬', isSystem: false },
      { id: 'cat-2', name: 'Utilities', color: '#00FF00', icon: '⚡', isSystem: true },
    ];

    const mockSubscriptions = [
      {
        id: 'sub-1',
        name: 'Netflix',
        amount: 15,
        billingCycle: 'monthly',
        category: { id: 'cat-1' },
      },
      {
        id: 'sub-2',
        name: 'Spotify',
        amount: 10,
        billingCycle: 'monthly',
        category: { id: 'cat-1' },
      },
      {
        id: 'sub-3',
        name: 'Electric',
        amount: 120,
        billingCycle: 'yearly',
        category: { id: 'cat-2' },
      },
    ];

    mockEM.find.mockImplementation((entity: unknown) => {
      const entityName = (entity as { name: string }).name;
      if (entityName === 'Subscription') return Promise.resolve(mockSubscriptions);
      if (entityName === 'Category') return Promise.resolve(mockCategories);
      return Promise.resolve([]);
    });

    const request = new Request('http://localhost/api/stats/by-category');

    const response = await GET(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(Array.isArray(data.data)).toBe(true);
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/stats/by-category');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return empty stats when no subscriptions', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    mockEM.find.mockImplementation((entity: unknown) => {
      const entityName = (entity as { name: string }).name;
      if (entityName === 'Subscription') return Promise.resolve([]);
      if (entityName === 'Category') return Promise.resolve([]);
      return Promise.resolve([]);
    });

    const request = new Request('http://localhost/api/stats/by-category');

    const response = await GET(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toEqual([]);
  });
});
