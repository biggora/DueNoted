import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/api-key');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('/api/stats/summary', () => {
  const mockEM = {
    find: vi.fn(),
    count: vi.fn().mockResolvedValue(5),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should calculate monthly and yearly totals correctly', async () => {
    (headers as Mock).mockResolvedValue({
      get: vi.fn().mockReturnValue('user-1'),
    });

    const mockSubscriptions = [
      { amount: 10, billingCycle: 'monthly' },
      { amount: 120, billingCycle: 'yearly' },
    ];
    mockEM.find.mockResolvedValue(mockSubscriptions);

    const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.monthlyTotal).toBe(20); // 10 + (120/12)
    expect(data.data.yearlyTotal).toBe(240); // 20 * 12
    expect(data.data.activeCount).toBe(2);
  });

  it('should return 200 for an API key with a valid permission', async () => {
    (headers as Mock).mockResolvedValue({
      get: vi.fn((name: string) => (name === 'x-api-key' ? 'sk_valid_key' : null)),
    });
    (validateApiKey as Mock).mockResolvedValue({
      userId: 'user-1',
      role: 'user',
      permission: ApiKeyPermission.READ_ONLY,
    });
    mockEM.find.mockResolvedValue([]);

    const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });

    expect(response.status).toBe(200);
    expect(validateApiKey).toHaveBeenCalledWith('sk_valid_key');
  });
});
