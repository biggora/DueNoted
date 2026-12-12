import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { proxy, resetRateLimitMap } from './proxy';
import { signAccessToken, verifyToken } from './lib/jwt';
import { logger } from './lib/logger';
import { AuditAction, logSecurityEvent } from './lib/audit-logger';
import { NextResponse } from 'next/server';
import { getEM } from './lib/db';
import { hashToken } from './lib/token';

const { mockNextCookiesSet } = vi.hoisted(() => ({
  mockNextCookiesSet: vi.fn(),
}));

// Mock dependencies
vi.mock('./lib/jwt', () => ({
  verifyToken: vi.fn(),
  signAccessToken: vi.fn(),
}));

vi.mock('./lib/db', () => ({
  getEM: vi.fn(),
}));

vi.mock('./lib/token', () => ({
  hashToken: vi.fn(),
}));

vi.mock('./lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('./lib/audit-logger', async () => {
  const actual = await vi.importActual<typeof import('./lib/audit-logger')>('./lib/audit-logger');
  return {
    ...actual,
    logSecurityEvent: vi.fn(),
  };
});

// Mock NextResponse - simpler approach that returns actual Response-like objects
vi.mock('next/server', () => ({
  NextResponse: {
    json: vi.fn().mockImplementation((body, init?) => ({
      status: init?.status || 200,
      body,
    })),
    redirect: vi.fn().mockImplementation((url) => ({
      redirected: true,
      url,
    })),
    next: vi.fn().mockImplementation(() => {
      // Return a mock response that has headers
      const headers = new Headers();
      headers.set('x-user-id', 'test-user');
      headers.set('x-user-role', 'USER');
      return {
        headers,
        cookies: {
          set: mockNextCookiesSet,
        },
        request: {
          headers,
        },
      };
    }),
  },
}));

describe('proxy middleware', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockRequest: any;

  beforeEach(() => {
    resetRateLimitMap();
    mockNextCookiesSet.mockReset();
    // Mock request as NextRequest
    mockRequest = {
      url: 'http://localhost:3000/dashboard',
      nextUrl: {
        pathname: '/dashboard',
      },
      method: 'GET',
      headers: new Headers({
        'user-agent': 'TestAgent/1.0',
      }),
      cookies: {
        get: vi.fn(),
      },
      ip: '192.168.1.100',
    };

    mockRequest.cookies.get.mockImplementation((name: string) => {
      if (name === 'token') return undefined;
      if (name === 'refresh_token') return undefined;
      return undefined;
    });

    // Default: token verification successful with user payload
    vi.mocked(verifyToken).mockResolvedValue({
      userId: 'user-123',
      email: 'user@example.com',
      role: 'user' as const,
    });
    vi.mocked(signAccessToken).mockResolvedValue('refreshed-access-token');
    vi.mocked(getEM).mockResolvedValue({
      findOne: vi.fn().mockResolvedValue({
        revoked: false,
        expiresAt: new Date(Date.now() + 100000),
      }),
    } as never);
    vi.mocked(hashToken).mockReturnValue('hashed-refresh-token');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Request Logging', () => {
    it('should log incoming requests', async () => {
      // Provide a mock token for protected route
      mockRequest.cookies.get.mockReturnValue({ value: 'valid_token' });

      await proxy(mockRequest);

      expect(logger.info).toHaveBeenCalledWith({
        msg: 'Incoming Request',
        method: 'GET',
        url: '/dashboard',
      });
      expect(NextResponse.next).toHaveBeenCalled();
    });
  });

  describe('Rate Limiting', () => {
    it('should allow requests within rate limit', async () => {
      mockRequest.nextUrl.pathname = '/api/auth/login';
      process.env.SKIP_RATE_LIMIT = 'false';

      // Make 10 requests (limit is 10)
      for (let i = 0; i < 10; i++) {
        await proxy(mockRequest);
      }

      // Should not have been rate limited
      expect(NextResponse.json).not.toHaveBeenCalledWith(
        { error: 'Too many requests' },
        expect.anything()
      );
    });

    it('should block requests exceeding rate limit', async () => {
      mockRequest.nextUrl.pathname = '/api/auth/login';
      process.env.SKIP_RATE_LIMIT = 'false';

      // Make 11 requests (exceeds limit of 10)
      for (let i = 0; i < 11; i++) {
        await proxy(mockRequest);
      }

      // Last request should be rate limited
      expect(NextResponse.json).toHaveBeenCalledWith(
        { error: 'Too many requests' },
        { status: 429 }
      );

      expect(logger.warn).toHaveBeenCalledWith({
        msg: 'Rate Limit Exceeded',
        ip: '192.168.1.100',
        url: '/api/auth/login',
      });

      expect(logSecurityEvent).toHaveBeenCalledWith(
        null,
        AuditAction.RATE_LIMIT_EXCEEDED,
        'Rate limit exceeded for /api/auth/login',
        mockRequest,
        {
          metadata: {
            ip: '192.168.1.100',
            pathname: '/api/auth/login',
          },
        }
      );
    });

    it('should skip rate limiting when SKIP_RATE_LIMIT is true', async () => {
      mockRequest.nextUrl.pathname = '/api/auth/login';
      process.env.SKIP_RATE_LIMIT = 'true';

      // Make 100 requests
      for (let i = 0; i < 100; i++) {
        await proxy(mockRequest);
      }

      expect(NextResponse.json).not.toHaveBeenCalledWith(expect.objectContaining({ status: 429 }));
    });

    it('should not strict-rate-limit session inspection endpoints', async () => {
      mockRequest.nextUrl.pathname = '/api/auth/me';
      process.env.SKIP_RATE_LIMIT = 'false';

      for (let i = 0; i < 25; i++) {
        await proxy(mockRequest);
      }

      expect(NextResponse.json).not.toHaveBeenCalledWith(
        { error: 'Too many requests' },
        { status: 429 }
      );
    });

    it('should allow more refresh attempts before rate limiting session recovery', async () => {
      mockRequest.nextUrl.pathname = '/api/auth/refresh';
      process.env.SKIP_RATE_LIMIT = 'false';

      for (let i = 0; i < 30; i++) {
        await proxy(mockRequest);
      }

      expect(NextResponse.json).not.toHaveBeenCalledWith(
        { error: 'Too many requests' },
        { status: 429 }
      );

      await proxy(mockRequest);

      expect(NextResponse.json).toHaveBeenCalledWith(
        { error: 'Too many requests' },
        { status: 429 }
      );
    });

    it('should reset rate limit after time window', async () => {
      mockRequest.nextUrl.pathname = '/api/auth/login';
      process.env.SKIP_RATE_LIMIT = 'false';

      for (let i = 0; i < 10; i++) {
        await proxy(mockRequest);
      }

      resetRateLimitMap();
      await proxy(mockRequest);

      expect(NextResponse.json).not.toHaveBeenCalledWith(
        { error: 'Too many requests' },
        { status: 429 }
      );
    });

    it('should only rate limit auth endpoints', async () => {
      mockRequest.nextUrl.pathname = '/api/subscriptions';

      // Make 100 requests to non-auth endpoint
      for (let i = 0; i < 100; i++) {
        await proxy(mockRequest);
      }

      expect(NextResponse.json).not.toHaveBeenCalledWith(expect.objectContaining({ status: 429 }));
    });
  });

  describe('Unprotected Routes', () => {
    it('should allow access to public routes without token', async () => {
      mockRequest.nextUrl.pathname = '/login';
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
      expect(verifyToken).not.toHaveBeenCalled();
    });

    it('should allow access to static assets', async () => {
      mockRequest.nextUrl.pathname = '/_next/static/test.js';
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
      expect(verifyToken).not.toHaveBeenCalled();
    });

    it('should allow access to favicon', async () => {
      mockRequest.nextUrl.pathname = '/favicon.ico';
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
      expect(verifyToken).not.toHaveBeenCalled();
    });
  });

  describe('Protected Routes - No Token', () => {
    it('should recover protected page access with a valid refresh token when access token is missing', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      mockRequest.cookies.get.mockImplementation((name: string) => {
        if (name === 'refresh_token') return { value: 'valid_refresh_token' };
        return undefined;
      });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
      expect(mockNextCookiesSet).toHaveBeenCalledWith(
        'token',
        'refreshed-access-token',
        expect.objectContaining({ maxAge: 15 * 60, path: '/' })
      );
    });

    it('should redirect to login for protected page without token', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/login', mockRequest.url));
    });

    it('should return 401 for protected API route without token', async () => {
      mockRequest.nextUrl.pathname = '/api/subscriptions';
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.json).toHaveBeenCalledWith({ error: 'Unauthorized' }, { status: 401 });

      expect(logger.warn).toHaveBeenCalledWith({
        msg: 'Unauthorized Access Attempt',
        url: '/api/subscriptions',
        reason: 'No token',
      });

      expect(logSecurityEvent).toHaveBeenCalledWith(
        null,
        AuditAction.UNAUTHORIZED_ACCESS,
        'Unauthorized access attempt to /api/subscriptions',
        mockRequest,
        {
          metadata: {
            reason: 'No token provided',
            pathname: '/api/subscriptions',
          },
        }
      );
    });

    it('should redirect to login for root without token', async () => {
      mockRequest.nextUrl.pathname = '/';
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/login', mockRequest.url));
    });
  });

  describe('Protected Routes - Invalid Token', () => {
    it('should recover protected page access with a valid refresh token when access token is invalid', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      mockRequest.cookies.get.mockImplementation((name: string) => {
        if (name === 'token') return { value: 'invalid_token' };
        if (name === 'refresh_token') return { value: 'valid_refresh_token' };
        return undefined;
      });
      vi.mocked(verifyToken)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          userId: 'user-123',
          email: 'user@example.com',
          role: 'user' as const,
        });

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
      expect(signAccessToken).toHaveBeenCalled();
      expect(mockNextCookiesSet).toHaveBeenCalled();
    });

    it('should redirect to login for protected page with invalid token', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      mockRequest.cookies.get.mockImplementation((name: string) => {
        if (name === 'token') return { value: 'invalid_token' };
        return undefined;
      });
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/login', mockRequest.url));
    });

    it('should return 401 for protected API route with invalid token', async () => {
      mockRequest.nextUrl.pathname = '/api/subscriptions';
      // Provide a token, but verifyToken will return null (invalid)
      mockRequest.cookies.get.mockImplementation((name: string) => {
        if (name === 'token') return { value: 'invalid_token' };
        return undefined;
      });
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.json).toHaveBeenCalledWith({ error: 'Unauthorized' }, { status: 401 });

      expect(logger.warn).toHaveBeenCalledWith({
        msg: 'Unauthorized Access Attempt',
        url: '/api/subscriptions',
        reason: 'Invalid token',
      });

      expect(logSecurityEvent).toHaveBeenCalledWith(
        null,
        AuditAction.UNAUTHORIZED_ACCESS,
        'Unauthorized access attempt to /api/subscriptions',
        mockRequest,
        {
          metadata: {
            reason: 'Invalid token',
            pathname: '/api/subscriptions',
          },
        }
      );
    });
  });

  describe('API Key Bypass', () => {
    it('should allow requests with valid API key without JWT', async () => {
      mockRequest.nextUrl.pathname = '/api/subscriptions';
      const apiKeyHeaders = new Headers();
      apiKeyHeaders.set('x-api-key', 'sk_valid_key');
      mockRequest.headers = apiKeyHeaders;

      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
      expect(verifyToken).not.toHaveBeenCalled();
    });
  });

  describe('API Key Rate Limiting', () => {
    const KEY_A = 'sk_aaaa0000000000000000000000000000000000000000000001';
    const KEY_B = 'sk_bbbb0000000000000000000000000000000000000000000002';
    const envBackup = {
      skip: process.env.SKIP_RATE_LIMIT,
      perKey: process.env.API_KEY_RATE_LIMIT_PER_KEY,
      perIp: process.env.API_KEY_RATE_LIMIT_PER_IP,
    };

    const restoreEnv = (name: string, value: string | undefined) => {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    };

    const send = async (key: string, ip = '10.0.0.1', pathname = '/api/subscriptions') => {
      mockRequest.nextUrl.pathname = pathname;
      mockRequest.ip = ip;
      mockRequest.headers = new Headers({ 'x-api-key': key });
      vi.mocked(NextResponse.json).mockClear();
      await proxy(mockRequest);
      return vi
        .mocked(NextResponse.json)
        .mock.calls.some(
          ([body, init]) =>
            (body as { error?: string })?.error === 'Too many requests' && init?.status === 429
        );
    };

    beforeEach(() => {
      process.env.SKIP_RATE_LIMIT = 'false';
      process.env.API_KEY_RATE_LIMIT_PER_KEY = '3';
      process.env.API_KEY_RATE_LIMIT_PER_IP = '5';
    });

    afterEach(() => {
      restoreEnv('SKIP_RATE_LIMIT', envBackup.skip);
      restoreEnv('API_KEY_RATE_LIMIT_PER_KEY', envBackup.perKey);
      restoreEnv('API_KEY_RATE_LIMIT_PER_IP', envBackup.perIp);
    });

    it('allows requests under the limit', async () => {
      for (let i = 0; i < 3; i++) {
        expect(await send(KEY_A)).toBe(false);
      }
      expect(NextResponse.next).toHaveBeenCalled();
    });

    it('returns 429 over the per-key limit and audits without the full key', async () => {
      for (let i = 0; i < 3; i++) await send(KEY_A);

      expect(await send(KEY_A)).toBe(true);
      expect(NextResponse.json).toHaveBeenCalledWith(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
      expect(logSecurityEvent).toHaveBeenCalledWith(
        null,
        AuditAction.RATE_LIMIT_EXCEEDED,
        'API key rate limit exceeded for /api/subscriptions',
        mockRequest,
        {
          metadata: {
            ip: '10.0.0.1',
            pathname: '/api/subscriptions',
            scope: 'key',
            keyPrefix: 'sk_aaaa',
          },
        }
      );
      const serialized = JSON.stringify(vi.mocked(logSecurityEvent).mock.calls);
      expect(serialized).not.toContain(KEY_A);
      expect(JSON.stringify(vi.mocked(logger.warn).mock.calls)).not.toContain(KEY_A);
    });

    it('does not limit a different key prefix from the same IP', async () => {
      for (let i = 0; i < 4; i++) await send(KEY_A);

      expect(await send(KEY_B)).toBe(false);
    });

    it('limits the same key from a different IP, but not a different IP with a different key', async () => {
      for (let i = 0; i < 3; i++) await send(KEY_A, '10.0.0.1');

      expect(await send(KEY_A, '10.0.0.2')).toBe(true);
      expect(await send(KEY_B, '10.0.0.3')).toBe(false);
    });

    it('trips the per-IP limit across different keys', async () => {
      for (let i = 0; i < 5; i++) {
        expect(await send(`sk_key${i}000000000000`)).toBe(false);
      }

      expect(await send('sk_key9000000000000')).toBe(true);
      expect(logSecurityEvent).toHaveBeenCalledWith(
        null,
        AuditAction.RATE_LIMIT_EXCEEDED,
        expect.any(String),
        mockRequest,
        { metadata: expect.objectContaining({ scope: 'ip', keyPrefix: 'sk_key9' }) }
      );
    });

    it('is disabled when SKIP_RATE_LIMIT is true', async () => {
      process.env.SKIP_RATE_LIMIT = 'true';

      for (let i = 0; i < 20; i++) {
        expect(await send(KEY_A)).toBe(false);
      }
    });

    it('does not count x-api-key on non-protected paths', async () => {
      for (let i = 0; i < 10; i++) {
        expect(await send(KEY_A, '10.0.0.1', '/api/health')).toBe(false);
      }

      // Counters untouched: protected route still has its full budget
      for (let i = 0; i < 3; i++) {
        expect(await send(KEY_A)).toBe(false);
      }
    });
  });

  describe('API Key on admin-only areas', () => {
    beforeEach(() => {
      mockRequest.headers = new Headers({ 'x-api-key': 'sk_valid_key' });
      vi.mocked(verifyToken).mockResolvedValue(null);
    });

    it.each(['/api/admin/settings', '/api/users', '/api/settings/api-keys'])(
      'should reject x-api-key on %s with 403',
      async (pathname) => {
        mockRequest.nextUrl.pathname = pathname;

        await proxy(mockRequest);

        expect(NextResponse.json).toHaveBeenCalledWith(
          { error: 'API keys are not allowed for this endpoint' },
          { status: 403 }
        );
        expect(NextResponse.next).not.toHaveBeenCalled();
        expect(logSecurityEvent).toHaveBeenCalledWith(
          null,
          AuditAction.UNAUTHORIZED_ACCESS,
          expect.stringContaining(pathname),
          mockRequest,
          expect.any(Object)
        );
      }
    );

    it('should still pass x-api-key through on /api/reminders', async () => {
      mockRequest.nextUrl.pathname = '/api/reminders';

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
      expect(NextResponse.json).not.toHaveBeenCalled();
    });

    it.each(['/admin', '/settings'])(
      'should ignore x-api-key on page route %s and redirect to login without a session',
      async (pathname) => {
        mockRequest.nextUrl.pathname = pathname;

        await proxy(mockRequest);

        expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/login', mockRequest.url));
        expect(NextResponse.next).not.toHaveBeenCalled();
      }
    );
  });

  describe('Protected Routes - Valid Token', () => {
    it('should pass through valid token for protected page', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      mockRequest.cookies.get.mockReturnValue({ value: 'valid_token' });
      const mockPayload = {
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      };
      vi.mocked(verifyToken).mockResolvedValue(mockPayload);

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
    });

    it('should pass through valid token for protected API', async () => {
      mockRequest.nextUrl.pathname = '/api/subscriptions';
      mockRequest.cookies.get.mockReturnValue({ value: 'valid_token' });
      const mockPayload = {
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      };
      vi.mocked(verifyToken).mockResolvedValue(mockPayload);

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
    });

    it('should extract token from cookie', async () => {
      mockRequest.cookies.get.mockReturnValue({
        value: 'valid_token',
      });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(verifyToken).toHaveBeenCalledWith('valid_token');
    });

    it('should extract token from Authorization header', async () => {
      // Create a real Headers object with the Authorization header
      const authHeaders = new Headers();
      authHeaders.set('Authorization', 'Bearer valid_token');
      mockRequest.headers = authHeaders;

      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(verifyToken).toHaveBeenCalledWith('valid_token');
    });

    it('should prefer cookie over Authorization header', async () => {
      mockRequest.cookies.get.mockReturnValue({
        value: 'cookie_token',
      });

      // Create a real Headers object with the Authorization header
      const authHeaders = new Headers();
      authHeaders.set('Authorization', 'Bearer header_token');
      mockRequest.headers = authHeaders;

      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(verifyToken).toHaveBeenCalledWith('cookie_token');
    });
  });

  describe('Admin Routes - Authorization', () => {
    it('should allow admin access to admin routes', async () => {
      mockRequest.nextUrl.pathname = '/admin/users';
      mockRequest.cookies.get.mockReturnValue({ value: 'admin_token' });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'admin-123',
        email: 'admin@example.com',
        role: 'admin',
      });

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
    });

    it('should block non-admin users from admin routes', async () => {
      mockRequest.nextUrl.pathname = '/api/admin/users';
      mockRequest.cookies.get.mockReturnValue({ value: 'user_token' });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const, // Not admin
      });

      await proxy(mockRequest);

      expect(NextResponse.json).toHaveBeenCalledWith({ error: 'Forbidden' }, { status: 403 });

      expect(logger.warn).toHaveBeenCalledWith({
        msg: 'Forbidden Access Attempt',
        url: '/api/admin/users',
        userId: 'user-123',
        role: 'user' as string,
      });

      expect(logSecurityEvent).toHaveBeenCalledWith(
        null,
        AuditAction.UNAUTHORIZED_ACCESS,
        'Forbidden access attempt to /api/admin/users by non-admin user',
        mockRequest,
        {
          metadata: {
            userId: 'user-123',
            role: 'user' as string,
            pathname: '/api/admin/users',
            reason: 'Insufficient permissions (admin required)',
          },
        }
      );
    });

    it('should redirect non-admin users from admin pages', async () => {
      mockRequest.nextUrl.pathname = '/admin';
      mockRequest.cookies.get.mockReturnValue({ value: 'user_token' });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/', mockRequest.url));
    });

    it('should require admin role for /api/users routes', async () => {
      mockRequest.nextUrl.pathname = '/api/users';
      mockRequest.cookies.get.mockReturnValue({ value: 'user_token' });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(NextResponse.json).toHaveBeenCalledWith({ error: 'Forbidden' }, { status: 403 });
    });

    it('should require admin role for /api/settings routes', async () => {
      mockRequest.nextUrl.pathname = '/api/settings';
      mockRequest.cookies.get.mockReturnValue({ value: 'user_token' });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(NextResponse.json).toHaveBeenCalledWith({ error: 'Forbidden' }, { status: 403 });
    });

    it.each([
      '/api/settings/api-keys',
      '/api/settings/api-keys/3f2b8c1e-9d4a-4b7e-8f2a-1c2d3e4f5a6b',
    ])('should let non-admin users manage their own API keys on %s', async (pathname) => {
      mockRequest.nextUrl.pathname = pathname;
      mockRequest.cookies.get.mockReturnValue({ value: 'user_token' });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(NextResponse.next).toHaveBeenCalled();
      expect(NextResponse.json).not.toHaveBeenCalled();
    });

    it.each(['/api/settings', '/api/settings/some-key', '/api/settings/api-keysX'])(
      'should keep %s admin-only for non-admin users',
      async (pathname) => {
        mockRequest.nextUrl.pathname = pathname;
        mockRequest.cookies.get.mockReturnValue({ value: 'user_token' });
        vi.mocked(verifyToken).mockResolvedValue({
          userId: 'user-123',
          email: 'user@example.com',
          role: 'user' as const,
        });

        await proxy(mockRequest);

        expect(NextResponse.json).toHaveBeenCalledWith({ error: 'Forbidden' }, { status: 403 });
        expect(NextResponse.next).not.toHaveBeenCalled();
      }
    );

    it('should require admin role for /api/admin routes', async () => {
      mockRequest.nextUrl.pathname = '/api/admin';
      mockRequest.cookies.get.mockReturnValue({ value: 'user_token' });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      expect(NextResponse.json).toHaveBeenCalledWith({ error: 'Forbidden' }, { status: 403 });
    });
  });

  describe('Header Injection', () => {
    it('should inject x-user-id and x-user-role headers', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      mockRequest.cookies.get.mockReturnValue({ value: 'admin_token' });
      const mockPayload = {
        userId: 'user-123',
        email: 'admin@example.com',
        role: 'admin' as const,
      };
      vi.mocked(verifyToken).mockResolvedValue(mockPayload);

      await proxy(mockRequest);

      // Verify NextResponse.next() was called with headers
      expect(NextResponse.next).toHaveBeenCalledWith({
        request: {
          headers: expect.any(Headers),
        },
      });
    });

    it('should preserve existing request headers', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      mockRequest.cookies.get.mockReturnValue({ value: 'user_token' });
      vi.mocked(verifyToken).mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        role: 'user' as const,
      });

      await proxy(mockRequest);

      // Verify NextResponse.next() was called
      expect(NextResponse.next).toHaveBeenCalled();
    });
  });

  describe('Protected Routes List', () => {
    it('should match all protected routes', async () => {
      const protectedRoutes = [
        '/dashboard',
        '/subscriptions',
        '/documents',
        '/categories',
        '/notifications',
        '/reminders',
        '/settings',
        '/admin',
      ];

      for (const route of protectedRoutes) {
        mockRequest.nextUrl.pathname = route;
        vi.mocked(verifyToken).mockResolvedValue(null);

        await proxy(mockRequest);

        if (route === '/') {
          expect(NextResponse.redirect).toHaveBeenCalled();
        } else {
          expect(NextResponse.redirect).toHaveBeenCalled();
        }
      }
    });

    it('should match all protected API routes', async () => {
      const protectedApiRoutes = [
        '/api/subscriptions',
        '/api/documents',
        '/api/categories',
        '/api/notifications',
        '/api/reminders',
        '/api/users',
        '/api/stats',
        '/api/settings',
        '/api/admin',
        '/api/document-types',
        '/api/export',
        '/api/import',
        '/api/auth/me',
      ];

      // Skip rate limiting for this test to avoid 429 responses
      process.env.SKIP_RATE_LIMIT = 'true';

      for (const route of protectedApiRoutes) {
        mockRequest.nextUrl.pathname = route;
        vi.mocked(verifyToken).mockResolvedValue(null);

        await proxy(mockRequest);

        expect(NextResponse.json).toHaveBeenCalledWith({ error: 'Unauthorized' }, { status: 401 });
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle requests without x-forwarded-for header', async () => {
      mockRequest.nextUrl.pathname = '/api/auth/login';
      mockRequest.ip = '10.0.0.1';
      process.env.SKIP_RATE_LIMIT = 'false';

      // Create Headers without x-forwarded-for
      // Don't set x-forwarded-for, so it will return null
      mockRequest.headers = new Headers();

      // Make 11 requests to exceed the rate limit
      for (let i = 0; i < 11; i++) {
        await proxy(mockRequest);
      }

      // Should use IP address from a request object
      expect(logSecurityEvent).toHaveBeenCalledWith(
        null,
        AuditAction.RATE_LIMIT_EXCEEDED,
        expect.any(String),
        mockRequest,
        expect.any(Object)
      );
    });

    it('should handle malformed tokens gracefully', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      vi.mocked(verifyToken).mockResolvedValue(null);

      await proxy(mockRequest);

      expect(NextResponse.redirect).toHaveBeenCalled();
    });

    it('should handle database errors in token verification', async () => {
      mockRequest.nextUrl.pathname = '/dashboard';
      mockRequest.cookies.get.mockReturnValue({ value: 'broken_token' });
      vi.mocked(verifyToken).mockRejectedValue(new Error('JWT verification failed'));

      // Should not throw, should redirect
      await expect(proxy(mockRequest)).resolves.toBeDefined();
    });
  });
});
