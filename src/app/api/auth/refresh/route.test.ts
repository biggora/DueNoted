import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { cookies } from 'next/headers';
import { verifyToken, signAccessToken } from '@/lib/jwt';

vi.mock('next/headers');
vi.mock('@/lib/jwt');

describe('POST /api/auth/refresh', () => {
  const mockCookieStore = {
    get: vi.fn(),
    set: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (cookies as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockCookieStore);
  });

  it('should return 200 and new access token on successful refresh', async () => {
    const mockPayload = {
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    };

    mockCookieStore.get.mockReturnValue({ value: 'valid-refresh-token' });
    (verifyToken as Mock).mockResolvedValue(mockPayload);
    (signAccessToken as Mock).mockResolvedValue('new-access-token');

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
