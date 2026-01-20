import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken, signAccessToken } from '@/lib/jwt';
import { apiHandler } from '@/lib/api-wrapper';
import { AuthError } from '@/lib/errors';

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
export const POST = apiHandler(async () => {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refresh_token')?.value;

  if (!refreshToken) {
    throw new AuthError('No refresh token provided');
  }

  const payload = await verifyToken(refreshToken);

  if (!payload) {
    throw new AuthError('Invalid refresh token');
  }

  // Issue new access token
  const newAccessToken = await signAccessToken({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  });

  // Update cookie
  cookieStore.set('token', newAccessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 15 * 60, // 15 mins
    path: '/',
  });

  return NextResponse.json({
    success: true,
    data: {
      accessToken: newAccessToken,
    },
  });
});
