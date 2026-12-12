import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { signAccessToken, verifyToken, type UserPayload } from './lib/jwt';
import { logger } from './lib/logger';
import { logSecurityEvent, AuditAction } from './lib/audit-logger';
import { getEM } from './lib/db';
import { RefreshTokenEntity } from './entities/RefreshToken.entity';
import { hashToken } from './lib/token';
import { getAccessTokenCookieMaxAge } from './lib/auth-cookies';
import {
  checkRateLimit,
  getApiKeyBucketId,
  getClientIp,
  getRateLimitFromEnv,
  resetRateLimitMap as resetLimiter,
} from './lib/rate-limit';

const PROTECTED_ROUTES = [
  '/dashboard',
  '/subscriptions',
  '/documents',
  '/categories',
  '/notifications',
  '/reminders',
  '/settings',
  '/admin',
];

// Admin-only API areas: API keys are rejected here (key management is session-only).
const API_KEY_FORBIDDEN_PREFIXES = ['/api/admin', '/api/users', '/api/settings'];

const PROTECTED_API_ROUTES = [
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

const STRICT_AUTH_RATE_LIMIT_ROUTES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
];
const SESSION_AUTH_RATE_LIMIT_ROUTES = ['/api/auth/refresh'];

function getAuthRateLimit(pathname: string) {
  if (STRICT_AUTH_RATE_LIMIT_ROUTES.some((route) => pathname.startsWith(route))) {
    return { key: 'auth:strict', limit: 10 };
  }

  if (SESSION_AUTH_RATE_LIMIT_ROUTES.some((route) => pathname.startsWith(route))) {
    return { key: 'auth:session', limit: 30 };
  }

  return null;
}

export function resetRateLimitMap() {
  resetLimiter();
}

async function authenticateWithRefreshToken(refreshToken?: string): Promise<{
  payload: UserPayload;
  accessToken: string;
} | null> {
  if (!refreshToken) {
    return null;
  }

  try {
    const payload = await verifyToken(refreshToken);
    if (!payload) {
      return null;
    }

    const em = await getEM();
    const storedToken = await em.findOne(RefreshTokenEntity, {
      tokenHash: hashToken(refreshToken),
      user: payload.userId,
    });

    if (!storedToken || storedToken.revoked || storedToken.expiresAt < new Date()) {
      return null;
    }

    const accessToken = await signAccessToken({
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    });

    return { payload, accessToken };
  } catch (error) {
    logger.error({ msg: 'Refresh token fallback failed', error });
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Strip any client-supplied identity headers so they can never be forwarded
  // to the backend. Only this middleware may set them (on the authenticated path).
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete('x-user-id');
  requestHeaders.delete('x-user-role');

  logger.info({ msg: 'Incoming Request', method: request.method, url: pathname });

  // Rate Limiting for Auth Routes
  const rateLimitConfig =
    process.env.SKIP_RATE_LIMIT !== 'true' ? getAuthRateLimit(pathname) : null;

  if (rateLimitConfig) {
    const ip = getClientIp(request);

    if (checkRateLimit(`${rateLimitConfig.key}:${ip}`, rateLimitConfig.limit)) {
      logger.warn({ msg: 'Rate Limit Exceeded', ip, url: pathname });
      // Log rate limit exceeded as a security event
      await logSecurityEvent(
        null,
        AuditAction.RATE_LIMIT_EXCEEDED,
        `Rate limit exceeded for ${pathname}`,
        request as unknown as Request,
        {
          metadata: {
            ip,
            pathname,
          },
        }
      );
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
  }

  // Check protection
  const isProtectedRoute =
    PROTECTED_ROUTES.some((route) => pathname.startsWith(route)) || pathname === '/';
  const isProtectedApiRoute = PROTECTED_API_ROUTES.some((route) => pathname.startsWith(route));

  if (!isProtectedRoute && !isProtectedApiRoute) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const apiKey = request.headers.get('x-api-key');
  if (apiKey && isProtectedApiRoute && process.env.SKIP_RATE_LIMIT !== 'true') {
    const ip = getClientIp(request);
    const keyPrefix = getApiKeyBucketId(apiKey);
    const scope = checkRateLimit(
      `apikey:ip:${ip}`,
      getRateLimitFromEnv('API_KEY_RATE_LIMIT_PER_IP', 120)
    )
      ? 'ip'
      : checkRateLimit(
            `apikey:key:${keyPrefix}`,
            getRateLimitFromEnv('API_KEY_RATE_LIMIT_PER_KEY', 60)
          )
        ? 'key'
        : null;
    if (scope) {
      logger.warn({ msg: 'API Key Rate Limit Exceeded', ip, url: pathname, scope, keyPrefix });
      await logSecurityEvent(
        null,
        AuditAction.RATE_LIMIT_EXCEEDED,
        `API key rate limit exceeded for ${pathname}`,
        request as unknown as Request,
        { metadata: { ip, pathname, scope, keyPrefix } }
      );
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }
  }

  // API routes only: API-key requests are validated in the route handlers; they are never allowed on admin areas.
  // Page routes ignore the header and always require a session.
  if (isProtectedApiRoute && request.headers.get('x-api-key')) {
    if (API_KEY_FORBIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      logger.warn({ msg: 'API Key Forbidden', url: pathname });
      await logSecurityEvent(
        null,
        AuditAction.UNAUTHORIZED_ACCESS,
        `API key used on admin-only endpoint ${pathname}`,
        request as unknown as Request,
        {
          metadata: {
            pathname,
            reason: 'API keys are not allowed for this endpoint',
          },
        }
      );
      return NextResponse.json(
        { error: 'API keys are not allowed for this endpoint' },
        { status: 403 }
      );
    }

    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const token =
    request.cookies.get('token')?.value ||
    request.headers.get('Authorization')?.replace('Bearer ', '');
  const refreshToken = request.cookies.get('refresh_token')?.value;
  let refreshedAccessToken: string | null = null;

  if (!token) {
    const refreshedSession = await authenticateWithRefreshToken(refreshToken);
    if (refreshedSession) {
      refreshedAccessToken = refreshedSession.accessToken;
    } else {
      if (isProtectedApiRoute) {
        logger.warn({ msg: 'Unauthorized Access Attempt', url: pathname, reason: 'No token' });
        // Log unauthorized access attempt
        await logSecurityEvent(
          null,
          AuditAction.UNAUTHORIZED_ACCESS,
          `Unauthorized access attempt to ${pathname}`,
          request as unknown as Request,
          {
            metadata: {
              reason: 'No token provided',
              pathname,
            },
          }
        );
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  let payload = null;

  if (token) {
    try {
      payload = await verifyToken(token);
    } catch (error) {
      logger.error({ msg: 'Token verification failed', url: pathname, error });
    }
  }

  if (!payload) {
    const refreshedSession = await authenticateWithRefreshToken(refreshToken);
    if (refreshedSession) {
      payload = refreshedSession.payload;
      refreshedAccessToken = refreshedSession.accessToken;
    }
  }

  if (!payload) {
    if (isProtectedApiRoute) {
      logger.warn({
        msg: 'Unauthorized Access Attempt',
        url: pathname,
        reason: token ? 'Invalid token' : 'No token',
      });
      await logSecurityEvent(
        null,
        AuditAction.UNAUTHORIZED_ACCESS,
        `Unauthorized access attempt to ${pathname}`,
        request as unknown as Request,
        {
          metadata: {
            reason: token ? 'Invalid token' : 'No token provided',
            pathname,
          },
        }
      );
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Role check
  // Regular users may manage their own API keys; the handlers scope by user and reject API-key auth.
  const isOwnApiKeysRoute =
    pathname === '/api/settings/api-keys' || pathname.startsWith('/api/settings/api-keys/');
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api/users') ||
    (pathname.startsWith('/api/settings') && !isOwnApiKeysRoute) ||
    pathname.startsWith('/api/admin')
  ) {
    if (payload.role !== 'admin') {
      if (isProtectedApiRoute) {
        logger.warn({
          msg: 'Forbidden Access Attempt',
          url: pathname,
          userId: payload.userId,
          role: payload.role,
        });
        // Log forbidden access attempt (non-admin trying to access admin routes)
        await logSecurityEvent(
          null,
          AuditAction.UNAUTHORIZED_ACCESS,
          `Forbidden access attempt to ${pathname} by non-admin user`,
          request as unknown as Request,
          {
            metadata: {
              userId: payload.userId,
              role: payload.role,
              pathname,
              reason: 'Insufficient permissions (admin required)',
            },
          }
        );
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // Pass user info to backend
  requestHeaders.set('x-user-id', payload.userId);
  requestHeaders.set('x-user-role', payload.role);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  if (refreshedAccessToken) {
    response.cookies.set('token', refreshedAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: getAccessTokenCookieMaxAge(),
      path: '/',
    });
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|favicon/.*).*)'],
};
