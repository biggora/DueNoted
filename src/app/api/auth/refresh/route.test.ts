import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { cookies } from 'next/headers';
import { verifyToken, signAccessToken, signRefreshToken } from '@/lib/jwt';
import { getEM } from '@/lib/db';
import { hashToken } from '@/lib/token';
import { UserEntity } from '@/entities/User.entity';

vi.mock('next/headers');
vi.mock('@/lib/jwt');
vi.mock('@/lib/db');
vi.mock('@/lib/token');
vi.mock('@/lib/audit-logger', () => ({
  logAuthAction: vi.fn(),
  logSecurityEvent: vi.fn(),
  AuditAction: {
    TOKEN_INVALIDATED: 'token_invalidated',
    TOKEN_REFRESHED: 'token_refreshed',
  },
}));

describe('POST /api/auth/refresh', () => {
  const mockCookieStore = {
    get: vi.fn(),
    set: vi.fn(),
  };

  const mockEM = {
    findOne: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(),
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
    mockEM.find.mockResolvedValue([]);
    mockEM.persist.mockReturnValue(mockEM);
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
    mockEM.findOne
      .mockResolvedValueOnce({ id: '1', email: 'test@example.com' } as UserEntity)
      .mockResolvedValueOnce({
        revoked: false,
        createdAt: new Date(Date.now()),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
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
        maxAge: 15 * 60,
        sameSite: 'lax',
        path: '/',
      })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refresh_token',
      'new-refresh-token',
      expect.objectContaining({
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60,
        sameSite: 'lax',
        path: '/',
      })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'remember_me',
      'false',
      expect.objectContaining({
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60,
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
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refresh_token',
      '',
      expect.objectContaining({ maxAge: 0, path: '/' })
    );
  });

  it('should clear cookies when the stored refresh token is revoked', async () => {
    const mockPayload = {
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    };

    (verifyToken as Mock).mockResolvedValue(mockPayload);
    mockEM.findOne
      .mockResolvedValueOnce({ id: '1', email: 'test@example.com' } as UserEntity)
      .mockResolvedValueOnce({
        revoked: true,
        createdAt: new Date(Date.now()),
        expiresAt: new Date(Date.now() + 1000000),
      });

    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.message).toBe('Refresh token reuse detected. Please sign in again.');
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'token',
      '',
      expect.objectContaining({ maxAge: 0, path: '/' })
    );
  });

  it('should not revoke all active sessions when a previously rotated token is reused', async () => {
    const mockPayload = {
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    };

    (verifyToken as Mock).mockResolvedValue(mockPayload);
    mockEM.findOne
      .mockResolvedValueOnce({ id: '1', email: 'test@example.com' } as UserEntity)
      .mockResolvedValueOnce({
        revoked: true,
        replacedByTokenHash: 'new-token-hash',
        createdAt: new Date(Date.now()),
        expiresAt: new Date(Date.now() + 1000000),
      });

    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);

    expect(response.status).toBe(401);
    expect(mockEM.find).not.toHaveBeenCalled();
  });

  it('should clear cookies when the stored refresh token is expired', async () => {
    const mockPayload = {
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    };

    (verifyToken as Mock).mockResolvedValue(mockPayload);
    mockEM.findOne
      .mockResolvedValueOnce({ id: '1', email: 'test@example.com' } as UserEntity)
      .mockResolvedValueOnce({
        revoked: false,
        createdAt: new Date(Date.now()),
        expiresAt: new Date(Date.now() - 1000),
      });

    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.message).toBe('Refresh token expired');
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'remember_me',
      '',
      expect.objectContaining({ maxAge: 0, path: '/' })
    );
  });

  it('should keep the access-token cookie short-lived for remembered refresh sessions', async () => {
    const mockPayload = {
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    };

    (verifyToken as Mock).mockResolvedValue(mockPayload);
    (signAccessToken as Mock).mockResolvedValue('new-access-token');
    (signRefreshToken as Mock).mockResolvedValue('new-refresh-token');
    mockEM.findOne
      .mockResolvedValueOnce({ id: '1', email: 'test@example.com' } as UserEntity)
      .mockResolvedValueOnce({
        revoked: false,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);

    expect(response.status).toBe(200);
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'token',
      'new-access-token',
      expect.objectContaining({ maxAge: 15 * 60 })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refresh_token',
      'new-refresh-token',
      expect.objectContaining({ maxAge: 60 * 24 * 60 * 60 })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'remember_me',
      'true',
      expect.objectContaining({ maxAge: 60 * 24 * 60 * 60 })
    );
  });

  it('should ignore a tampered remember_me cookie and keep a short-lived session short-lived', async () => {
    const mockPayload = {
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    };

    mockCookieStore.get.mockImplementation((key: string) => {
      if (key === 'refresh_token') return { value: 'valid-refresh-token' };
      if (key === 'remember_me') return { value: 'true' };
      return undefined;
    });
    (verifyToken as Mock).mockResolvedValue(mockPayload);
    (signAccessToken as Mock).mockResolvedValue('new-access-token');
    (signRefreshToken as Mock).mockResolvedValue('new-refresh-token');
    const tokenNow = Date.now();
    mockEM.findOne
      .mockResolvedValueOnce({ id: '1', email: 'test@example.com' } as UserEntity)
      .mockResolvedValueOnce({
        revoked: false,
        createdAt: new Date(tokenNow),
        expiresAt: new Date(tokenNow + 7 * 24 * 60 * 60 * 1000),
      });

    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);

    expect(response.status).toBe(200);
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refresh_token',
      'new-refresh-token',
      expect.objectContaining({ maxAge: 7 * 24 * 60 * 60 })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'remember_me',
      'false',
      expect.objectContaining({ maxAge: 7 * 24 * 60 * 60 })
    );
  });
});
