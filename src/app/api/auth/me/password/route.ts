import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity } from '@/entities/User.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';
import { changePasswordSchema, validateBody } from '@/lib/validation';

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
  const { currentPassword, newPassword } = validateBody(changePasswordSchema, body);

  const em = await getEM();
  const user = await em.findOne(UserEntity, { id: userId as string });

  if (!user) {
    throw new AuthError('User not found');
  }

  // Verify the current password
  const { comparePassword } = await import('@/lib/password');
  const isValidPassword = await comparePassword(currentPassword, user.passwordHash);

  if (!isValidPassword) {
    throw new ValidationError('Current password is incorrect');
  }

  // Hash new password
  const { hashPassword } = await import('@/lib/password');

  user.passwordHash = await hashPassword(newPassword);
  user.updatedAt = new Date();

  await em.persist(user).flush();

  return NextResponse.json({
    success: true,
    message: 'Password changed successfully',
  });
});
