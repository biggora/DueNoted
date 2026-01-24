import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken, signAccessToken, signRefreshToken } from '@/lib/jwt';
import { apiHandler } from '@/lib/api-wrapper';
import { AuthError } from '@/lib/errors';
import { getEM } from '@/lib/db';
import { RefreshTokenEntity } from '@/entities/RefreshToken.entity';
import { hashToken } from '@/lib/token';
import { logAuthAction, logSecurityEvent, AuditAction } from '@/lib/audit-logger';
import { UserEntity } from '@/entities/User.entity';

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
  const rememberMe = cookieStore.get('remember_me')?.value === 'true';

  if (!refreshToken) {
    throw new AuthError('No refresh token provided');
  }

  const payload = await verifyToken(refreshToken);

  if (!payload) {
    throw new AuthError('Invalid refresh token');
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
    throw new AuthError('Invalid refresh token');
  }

  // Reuse Detection
  if (storedToken.revoked) {
    // If a revoked token is used, it might mean the token was stolen
    // Revoke all valid tokens for this user family
    // Note: In a more complex system we might trace the 'replacedByTokenHash' chain
    // For now, revoke all tokens for this user to force re-login
    const allUserTokens = await em.find(RefreshTokenEntity, {
      user: payload.userId,
      revoked: false,
    });
    allUserTokens.forEach((t) => (t.revoked = true));
    await em.flush();

    await logSecurityEvent(
      user,
      AuditAction.TOKEN_INVALIDATED,
      'Refresh token reuse detected - all tokens revoked',
      req,
      {
        metadata: {
          email: payload.email,
          reason: 'Token reuse detected',
          tokensRevoked: allUserTokens.length,
        },
      }
    );

    throw new AuthError('Refresh token reuse detected. Please sign in again.');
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
    throw new AuthError('Refresh token expired');
  }

  // Issue new access token
  const newAccessToken = await signAccessToken({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  });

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

  em.persist(storedToken);
  await em.flush();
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
  cookieStore.set('token', newAccessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: rememberMe ? 30 * 24 * 60 * 60 : 15 * 60,
    path: '/',
  });

  cookieStore.set('refresh_token', newRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: rememberMe ? 60 * 24 * 60 * 60 : 7 * 24 * 60 * 60,
    path: '/',
  });

  return NextResponse.json({
    success: true,
    data: {
      accessToken: newAccessToken,
    },
  });
});
