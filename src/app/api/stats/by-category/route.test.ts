import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { CategoryEntity } from '@/entities/Category.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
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

  it('should only load system and own categories, not other users categories', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const categories = [
      { id: 'cat-sys', name: 'Utilities', color: '#00FF00', icon: null, isSystem: true },
      {
        id: 'cat-own',
        name: 'Mine',
        color: '#FF0000',
        icon: null,
        isSystem: false,
        user: 'user-1',
      },
      {
        id: 'cat-other',
        name: 'Secret',
        color: '#0000FF',
        icon: null,
        isSystem: false,
        user: 'user-2',
      },
    ];

    // Emulate the DB applying the requested filter
    mockEM.find.mockImplementation((entity: unknown, where: Record<string, unknown>) => {
      if (entity !== CategoryEntity) return Promise.resolve([]);
      const or = (where.$or ?? []) as Array<{ isSystem?: boolean; user?: string }>;
      return Promise.resolve(
        categories.filter((c) =>
          or.some((cond) => (cond.isSystem ? c.isSystem : c.user === cond.user))
        )
      );
    });

    const response = await GET(new Request('http://localhost/api/stats/by-category'), {
      params: Promise.resolve({}),
    });
    const data = await response.json();

    expect(response.status).toBe(200);
    const categoryCall = mockEM.find.mock.calls.find(([entity]) => entity === CategoryEntity);
    expect(categoryCall?.[1]).toEqual({ $or: [{ isSystem: true }, { user: 'user-1' }] });
    const ids = data.data.map((c: { categoryId: string }) => c.categoryId);
    expect(ids).toContain('cat-sys');
    expect(ids).toContain('cat-own');
    expect(ids).not.toContain('cat-other');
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
      const response = await GET(new Request('http://localhost/api/stats/by-category'), {
        params: Promise.resolve({}),
      });
      expect(response.status).toBe(200);
      expect(mockEM.find).toHaveBeenCalled();
    });

    it('returns 401 when the API key is invalid', async () => {
      useApiKey(ApiKeyPermission.READ_ONLY);
      (validateApiKey as Mock).mockResolvedValue(null);
      const response = await GET(new Request('http://localhost/api/stats/by-category'), {
        params: Promise.resolve({}),
      });
      expect(response.status).toBe(401);
    });
  });
});
