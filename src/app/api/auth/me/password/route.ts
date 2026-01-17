import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User } from '@/entities/User';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';

/**
 * @swagger
 * /api/auth/me/password:
 *   patch:
 *     tags:
 *       - Auth
 *       - User
 *     summary: Change password
 *     description: Change the current user's password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password changed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Validation error or incorrect password
 *       401:
 *         description: Unauthorized
 */
export const PATCH = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const body = await req.json();
  const { currentPassword, newPassword } = body;

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { success: false, message: 'Current password and new password are required' },
      { status: 400 }
    );
  }

  if (newPassword.length < 6) {
    return NextResponse.json(
      { success: false, message: 'New password must be at least 6 characters' },
      { status: 400 }
    );
  }

  const em = await getEM();
  const user = await em.findOne(User, { id: userId as string });

  if (!user) {
    throw new AuthError('User not found');
  }

  // Verify current password
  const { comparePassword } = await import('@/lib/password');
  const isValidPassword = await comparePassword(currentPassword, user.passwordHash);

  if (!isValidPassword) {
    return NextResponse.json(
      { success: false, message: 'Current password is incorrect' },
      { status: 400 }
    );
  }

  // Hash new password
  const { hashPassword } = await import('@/lib/password');
  const passwordHash = await hashPassword(newPassword);
  user.passwordHash = passwordHash;
  user.updatedAt = new Date();

  await em.persistAndFlush(user);

  return NextResponse.json({
    success: true,
    message: 'Password changed successfully',
  });
});
