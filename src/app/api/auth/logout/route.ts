import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { RefreshTokenEntity } from '@/entities/RefreshToken.entity';
import { hashToken } from '@/lib/token';
import { logAuthAction, AuditAction } from '@/lib/audit-logger';
import { verifyToken } from '@/lib/jwt';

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
export const POST = apiHandler(async (req: Request) => {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refresh_token')?.value;
  let userEmail: string | undefined;

  if (refreshToken) {
    const em = await getEM();
    const tokenHash = hashToken(refreshToken);

    // Revoke the token if found
    const storedToken = await em.findOne(RefreshTokenEntity, { tokenHash });
    if (storedToken) {
      storedToken.revoked = true;
      await em.flush();
    }

    // Try to get user email from token for audit logging
    const payload = await verifyToken(refreshToken);
    if (payload) {
      userEmail = payload.email;
    }
  }

  cookieStore.delete('token');
  cookieStore.delete('refresh_token');
  cookieStore.delete('remember_me');

  // Log logout if we have user info
  if (userEmail) {
    await logAuthAction(null, AuditAction.LOGOUT, `User logged out: ${userEmail}`, req, {
      metadata: {
        email: userEmail,
      },
    });
  }

  return NextResponse.json({
    success: true,
    message: 'Logged out successfully',
  });
});
