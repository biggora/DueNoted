import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity } from '@/entities/User.entity';
import { PasswordResetTokenEntity } from '@/entities/PasswordResetToken.entity';
import { generateResetToken } from '@/lib/token';
import { validateBody, forgotPasswordSchema } from '@/lib/validation';
import { apiHandler } from '@/lib/api-wrapper';
import { sendEmail, isEmailConfigured } from '@/lib/email';
import { getPasswordResetEmailTemplate } from '@/app/email-templates/password-reset';
import { logger } from '@/lib/logger';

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
export const POST = apiHandler(async (request: Request) => {
  const body = await request.json();
  const { email } = validateBody(forgotPasswordSchema, body);

  const em = await getEM();
  const user = await em.findOne(UserEntity, { email });

  // Always return success to prevent email enumeration
  if (!user) {
    return NextResponse.json(
      {
        success: true,
        message: 'If the email exists, a reset link has been sent',
      },
      { status: 200 }
    );
  }

  // Invalidate any existing reset tokens for this user
  await em.nativeUpdate(PasswordResetTokenEntity, { user: user.id, used: false }, { used: true });

  // Generate new reset token
  const { token, hashedToken, expiresAt } = generateResetToken();

  // Create a reset token record
  const resetToken = em.create(PasswordResetTokenEntity, {
    token: hashedToken,
    expiresAt,
    user,
    used: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as PasswordResetTokenEntity);

  await em.persist(resetToken).flush();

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
    logger.info(`Password reset link for ${email}: ${resetUrl}`);
  }

  return NextResponse.json(
    {
      success: true,
      message: 'If the email exists, a reset link has been sent',
      data: isDev && !isEmailConfigured() ? { resetUrl, token } : undefined,
    },
    { status: 200 }
  );
});
