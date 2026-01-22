import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from './lib/jwt';
import { logger } from './lib/logger';
import { logSecurityEvent, AuditAction } from './lib/audit-logger';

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

const rateLimitMap = new Map<string, { count: number; startTime: number }>();

function checkRateLimit(ip: string, limit: number = 60): boolean {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute

  const record = rateLimitMap.get(ip) || { count: 0, startTime: now };

  if (now - record.startTime > windowMs) {
    record.count = 1;
    record.startTime = now;
  } else {
    record.count += 1;
  }

  rateLimitMap.set(ip, record);
  return record.count > limit;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  logger.info({ msg: 'Incoming Request', method: request.method, url: pathname });

  // Rate Limiting for Auth Routes
  if (pathname.startsWith('/api/auth/') && process.env.SKIP_RATE_LIMIT !== 'true') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ip = (request as any).ip || request.headers.get('x-forwarded-for') || '127.0.0.1';

    // Use a stricter limit for auth (10 req/min)
    if (checkRateLimit(`auth:${ip}`, 10)) {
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
    return NextResponse.next();
  }

  // Allow API Keys to bypass JWT check (validation happens in API route)
  if (request.headers.get('x-api-key')) {
    return NextResponse.next();
  }

  const token =
    request.cookies.get('token')?.value ||
    request.headers.get('Authorization')?.replace('Bearer ', '');

  if (!token) {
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

  const payload = await verifyToken(token);

  if (!payload) {
    if (isProtectedApiRoute) {
      logger.warn({ msg: 'Unauthorized Access Attempt', url: pathname, reason: 'Invalid token' });
      // Log unauthorized access attempt with invalid token
      await logSecurityEvent(
        null,
        AuditAction.UNAUTHORIZED_ACCESS,
        `Unauthorized access attempt to ${pathname}`,
        request as unknown as Request,
        {
          metadata: {
            reason: 'Invalid token',
            pathname,
          },
        }
      );
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Role check
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api/users') ||
    pathname.startsWith('/api/settings') ||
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
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-user-id', payload.userId);
  requestHeaders.set('x-user-role', payload.role);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|favicon/.*).*)'],
};
