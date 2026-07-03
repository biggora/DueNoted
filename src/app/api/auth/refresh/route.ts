import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken, signAccessToken, signRefreshToken } from '@/lib/jwt';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { RefreshTokenEntity } from '@/entities/RefreshToken.entity';
import { hashToken } from '@/lib/token';
import { logAuthAction, logSecurityEvent, AuditAction } from '@/lib/audit-logger';
import { UserEntity } from '@/entities/User.entity';
import {
  clearAuthCookies,
  setAccessTokenCookie,
  setRememberMeCookie,
  setRefreshTokenCookie,
} from '@/lib/auth-cookies';

const DEFAULT_REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60;
const REMEMBERED_REFRESH_TOKEN_MAX_AGE = 60 * 24 * 60 * 60;

function createUnauthorizedResponse(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
  message: string
) {
  clearAuthCookies(cookieStore);
  return NextResponse.json(
    {
      success: false,
      message,
      code: 'AUTH_ERROR',
    },
    { status: 401 }
  );
}

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Refresh access token
 *     description: Get a new access token using a valid refresh token cookie
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *       401:
 *         description: Invalid or missing refresh token
 */
export const POST = apiHandler(async (req: Request) => {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refresh_token')?.value;

  if (!refreshToken) {
    return createUnauthorizedResponse(cookieStore, 'No refresh token provided');
  }

  const payload = await verifyToken(refreshToken);

  if (!payload) {
    return createUnauthorizedResponse(cookieStore, 'Invalid refresh token');
  }

  const em = await getEM();
  const user = await em.findOne(UserEntity, { id: payload.userId });
  const tokenHash = hashToken(refreshToken);

  // Find the token in the database
  const storedToken = await em.findOne(RefreshTokenEntity, {
    tokenHash,
    user: payload.userId,
  });

  if (!storedToken) {
    // Token not found - could be malicious reuse or just old cleaned up token
    await logSecurityEvent(user, AuditAction.TOKEN_INVALIDATED, 'Invalid refresh token used', req, {
      metadata: {
        email: payload.email,
        reason: 'Token not found in database',
      },
    });
    return createUnauthorizedResponse(cookieStore, 'Invalid refresh token');
  }

  // Reuse Detection
  if (storedToken.revoked) {
    let tokensRevoked = 0;

    if (!storedToken.replacedByTokenHash) {
      // Tokens revoked without rotation still indicate a suspicious reuse attempt.
      const allUserTokens = await em.find(RefreshTokenEntity, {
        user: payload.userId,
        revoked: false,
      });
      allUserTokens.forEach((t) => (t.revoked = true));
      tokensRevoked = allUserTokens.length;
      await em.flush();
    }

    await logSecurityEvent(
      user,
      AuditAction.TOKEN_INVALIDATED,
      storedToken.replacedByTokenHash
        ? 'Rotated refresh token reused'
        : 'Refresh token reuse detected - all tokens revoked',
      req,
      {
        metadata: {
          email: payload.email,
          reason: storedToken.replacedByTokenHash
            ? 'Previously rotated token reused'
            : 'Token reuse detected',
          tokensRevoked,
        },
      }
    );

    return createUnauthorizedResponse(
      cookieStore,
      'Refresh token reuse detected. Please sign in again.'
    );
  }

  if (storedToken.expiresAt < new Date()) {
    storedToken.revoked = true;
    await em.flush();
    await logSecurityEvent(user, AuditAction.TOKEN_INVALIDATED, 'Expired refresh token used', req, {
      metadata: {
        email: payload.email,
        reason: 'Token expired',
      },
    });
    return createUnauthorizedResponse(cookieStore, 'Refresh token expired');
  }

  // Issue new access token
  const newAccessToken = await signAccessToken({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  });

  const refreshTokenLifetimeMs =
    storedToken.expiresAt.getTime() - (storedToken.createdAt?.getTime() ?? Date.now());
  const rememberMe = refreshTokenLifetimeMs > DEFAULT_REFRESH_TOKEN_MAX_AGE * 1000;

  // Issue new refresh token (Rotation)
  const refreshTokenExpiresIn = rememberMe ? '60d' : '7d';
  const refreshTokenExpiresAt = new Date(Date.now() + (rememberMe ? 60 : 7) * 24 * 60 * 60 * 1000);

  const newRefreshToken = await signRefreshToken(
    {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    },
    refreshTokenExpiresIn
  );

  const newTokenHash = hashToken(newRefreshToken);

  // Mark old token as revoked (used) and link to new one
  storedToken.revoked = true;
  storedToken.replacedByTokenHash = newTokenHash;

  // Create new token record
  const newRefreshTokenEntity = em.create(RefreshTokenEntity, {
    tokenHash: newTokenHash,
    user: payload.userId, // ID reference is enough
    expiresAt: refreshTokenExpiresAt,
    revoked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Atomically persist the revocation of the old token and the new token
  // in a single flush so rotation cannot leave the store in a partial state.
  em.persist(storedToken);
  em.persist(newRefreshTokenEntity);
  await em.flush();

  // Log token refresh
  await logAuthAction(
    user,
    AuditAction.TOKEN_REFRESHED,
    `Token refreshed for user: ${payload.email}`,
    req,
    {
      metadata: {
        email: payload.email,
        rememberMe,
      },
    }
  );

  // Update cookies
  setAccessTokenCookie(cookieStore, newAccessToken);
  const refreshCookieMaxAge = rememberMe
    ? REMEMBERED_REFRESH_TOKEN_MAX_AGE
    : DEFAULT_REFRESH_TOKEN_MAX_AGE;
  setRefreshTokenCookie(cookieStore, newRefreshToken, refreshCookieMaxAge);
  setRememberMeCookie(cookieStore, rememberMe, refreshCookieMaxAge);

  return NextResponse.json({
    success: true,
    data: {
      accessToken: newAccessToken,
    },
  });
});
