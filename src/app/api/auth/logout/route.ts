import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { RefreshToken } from '@/entities/RefreshToken';
import { hashToken } from '@/lib/token';

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     tags:
 *       - Auth
 *     summary: User logout
 *     description: Logout user by clearing cookies
 *     responses:
 *       200:
 *         description: Logged out successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
export const POST = apiHandler(async () => {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refresh_token')?.value;

  if (refreshToken) {
    const em = await getEM();
    const tokenHash = hashToken(refreshToken);

    // Revoke the token if found
    const storedToken = await em.findOne(RefreshToken, { tokenHash });
    if (storedToken) {
      storedToken.revoked = true;
      await em.flush();
    }
  }

  cookieStore.delete('token');
  cookieStore.delete('refresh_token');
  cookieStore.delete('remember_me');

  return NextResponse.json({
    success: true,
    message: 'Logged out successfully',
  });
});
