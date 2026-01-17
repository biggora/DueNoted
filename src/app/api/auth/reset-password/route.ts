import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User } from '@/entities/User';
import { PasswordResetToken } from '@/entities/PasswordResetToken';
import { hashResetToken } from '@/lib/token';
import { hashPassword } from '@/lib/password';
import { validateBody, resetPasswordSchema } from '@/lib/validation';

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
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, password } = validateBody(resetPasswordSchema, body);

    const em = await getEM();
    const hashedToken = hashResetToken(token);

    // Find valid reset token
    const resetToken = await em.findOne(
      PasswordResetToken,
      {
        token: hashedToken,
        used: false,
        expiresAt: { $gt: new Date() },
      },
      { populate: ['user'] }
    );

    if (!resetToken) {
      return NextResponse.json({ error: 'Invalid or expired reset token' }, { status: 400 });
    }

    // Update user password
    const user = resetToken.user as User;
    user.passwordHash = await hashPassword(password);

    // Mark token as used
    resetToken.used = true;

    await em.flush();

    return NextResponse.json({ message: 'Password has been reset successfully' }, { status: 200 });
  } catch (error) {
    if (error && typeof error === 'object' && 'issues' in error) {
      return NextResponse.json({ error: 'Validation Error', details: error }, { status: 400 });
    }
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
