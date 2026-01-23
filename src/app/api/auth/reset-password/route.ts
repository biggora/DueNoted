import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity } from '@/entities/User.entity';
import { PasswordResetTokenEntity } from '@/entities/PasswordResetToken.entity';
import { hashResetToken } from '@/lib/token';
import { hashPassword } from '@/lib/password';
import { validateBody, resetPasswordSchema } from '@/lib/validation';
import { apiHandler } from '@/lib/api-wrapper';
import { ValidationError } from '@/lib/errors';

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Reset password
 *     description: Reset password using a valid token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *             properties:
 *               token:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid or expired token / Validation error
 */
export const POST = apiHandler(async (request: Request) => {
  const body = await request.json();
  const { token, password } = validateBody(resetPasswordSchema, body);

  const em = await getEM();
  const hashedToken = hashResetToken(token);

  // Find valid reset token
  const resetToken = await em.findOne(
    PasswordResetTokenEntity,
    {
      token: hashedToken,
      used: false,
      expiresAt: { $gt: new Date() },
    },
    { populate: ['user'] }
  );

  if (!resetToken) {
    throw new ValidationError('Invalid or expired reset token');
  }

  // Update user password
  const user = resetToken.user as UserEntity;
  user.passwordHash = await hashPassword(password);

  // Mark token as used
  resetToken.used = true;

  await em.flush();

  return NextResponse.json({
    success: true,
    message: 'Password has been reset successfully',
  });
});
