import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { cookies } from 'next/headers';
import { verifyToken, signAccessToken, signRefreshToken } from '@/lib/jwt';
import { getEM } from '@/lib/db';
import { hashToken } from '@/lib/token';

vi.mock('next/headers');
vi.mock('@/lib/jwt');
vi.mock('@/lib/db');
vi.mock('@/lib/token');

describe('POST /api/auth/refresh', () => {
  const mockCookieStore = {
    get: vi.fn(),
    set: vi.fn(),
  };

  const mockEM = {
    findOne: vi.fn(),
    create: vi.fn(),
    persistAndFlush: vi.fn(),
    flush: vi.fn(),
    find: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (cookies as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockCookieStore);
    (getEM as Mock).mockResolvedValue(mockEM);
    (hashToken as Mock).mockReturnValue('hashed-token');
    // Default mocks for cookie and remember_me
    mockCookieStore.get.mockImplementation((key: string) => {
      if (key === 'refresh_token') return { value: 'valid-refresh-token' };
      if (key === 'remember_me') return { value: 'false' };
      return undefined;
    });
  });

  it('should return 200 and new access token on successful refresh', async () => {
    const mockPayload = {
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    };

    (verifyToken as Mock).mockResolvedValue(mockPayload);
    (signAccessToken as Mock).mockResolvedValue('new-access-token');
    (signRefreshToken as Mock).mockResolvedValue('new-refresh-token');
    mockEM.findOne.mockResolvedValue({
      revoked: false,
      expiresAt: new Date(Date.now() + 1000000),
    });

    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.accessToken).toBe('new-access-token');
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'token',
      'new-access-token',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      })
    );
  });

  it('should return 401 when no refresh token provided', async () => {
    mockCookieStore.get.mockReturnValue(undefined);

    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.message).toBe('No refresh token provided');
  });

  it('should return 401 for invalid refresh token', async () => {
    mockCookieStore.get.mockReturnValue({ value: 'invalid-token' });
    (verifyToken as Mock).mockResolvedValue(null);

    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Invalid refresh token');
  });
});
