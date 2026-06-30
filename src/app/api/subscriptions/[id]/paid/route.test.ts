import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { PATCH } from './route';
import { headers } from 'next/headers';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';

const { mockMarkAsPaid } = vi.hoisted(() => ({
  mockMarkAsPaid: vi.fn(),
}));

vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));
vi.mock('@/lib/api-key', () => ({
  validateApiKey: vi.fn(),
}));
vi.mock('@/database/services/SubscriptionService', () => ({
  SubscriptionService: vi.fn().mockImplementation(() => ({
    markAsPaid: mockMarkAsPaid,
  })),
}));

describe('/api/subscriptions/[id]/paid', () => {
  const mockHeadersGet = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (headers as Mock).mockResolvedValue({ get: mockHeadersGet });
  });

  it('should return 403 with exact scope message for sync API key', async () => {
    mockHeadersGet.mockImplementation((name: string) => {
      if (name === 'x-api-key') {
        return 'sk_sync';
      }

      return null;
    });
    vi.mocked(validateApiKey).mockResolvedValue({
      userId: 'user-1',
      role: 'user',
      permission: ApiKeyPermission.SYNC,
    });

    const response = await PATCH(new Request('http://localhost/api/subscriptions/sub-1/paid'), {
      params: Promise.resolve({ id: 'sub-1' }),
    });
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.message).toBe('missing scope: subscriptions:update');
    expect(data.code).toBe('FORBIDDEN_ERROR');
    expect(mockMarkAsPaid).not.toHaveBeenCalled();
  });
});
