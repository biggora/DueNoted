import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { cookies } from 'next/headers';
import { getEM } from '@/lib/db';

vi.mock('next/headers');
vi.mock('@/lib/db');

describe('POST /api/auth/logout', () => {
  const mockCookieStore = {
    get: vi.fn(),
    set: vi.fn(),
  };

  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (cookies as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockCookieStore);
    (getEM as Mock).mockResolvedValue(mockEM);
    // No refresh token by default
    mockCookieStore.get.mockReturnValue(undefined);
    mockEM.findOne.mockResolvedValue(null);
  });

  it('should return 200 and clear cookies on successful logout', async () => {
    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Logged out successfully');
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'token',
      '',
      expect.objectContaining({ maxAge: 0, path: '/' })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refresh_token',
      '',
      expect.objectContaining({ maxAge: 0, path: '/' })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'remember_me',
      '',
      expect.objectContaining({ maxAge: 0, path: '/' })
    );
  });
});
