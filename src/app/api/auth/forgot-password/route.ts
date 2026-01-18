import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User } from '@/entities/User';
import { PasswordResetToken } from '@/entities/PasswordResetToken';
import { generateResetToken } from '@/lib/token';
import { validateBody, forgotPasswordSchema } from '@/lib/validation';
import { sendEmail, isEmailConfigured } from '@/lib/email';
import { getPasswordResetEmailTemplate } from '@/app/email-templates/password-reset';

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Request password reset
 *     description: Request a password reset email
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Reset info sent (always success)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Validation error
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = validateBody(forgotPasswordSchema, body);

    const em = await getEM();
    const user = await em.findOne(User, { email });

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json(
        { message: 'If the email exists, a reset link has been sent' },
        { status: 200 }
      );
    }

    // Invalidate any existing reset tokens for this user
    await em.nativeUpdate(PasswordResetToken, { user: user.id, used: false }, { used: true });

    // Generate new reset token
    const { token, hashedToken, expiresAt } = generateResetToken();

    // Create a reset token record
    const resetToken = em.create(PasswordResetToken, {
      token: hashedToken,
      expiresAt,
      user,
      used: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as unknown as PasswordResetToken);

    await em.persistAndFlush(resetToken);

    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
    const isDev = process.env.NODE_ENV === 'development';

    // Send email if configured
    if (isEmailConfigured()) {
      const emailTemplate = getPasswordResetEmailTemplate({
        userName: user.name,
        resetUrl,
      });

      await sendEmail({
        to: user.email,
        subject: emailTemplate.subject,
        html: emailTemplate.html,
        text: emailTemplate.text,
      });
    } else {
      console.log(`Password reset link for ${email}: ${resetUrl}`);
    }

    return NextResponse.json(
      {
        message: 'If the email exists, a reset link has been sent',
        ...(isDev && !isEmailConfigured() && { resetUrl, token }),
      },
      { status: 200 }
    );
  } catch (error) {
    if (error && typeof error === 'object' && 'issues' in error) {
      return NextResponse.json({ error: 'Validation Error', details: error }, { status: 400 });
    }
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
