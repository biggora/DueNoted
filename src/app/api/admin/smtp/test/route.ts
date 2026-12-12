import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';
import { sendEmail, isEmailConfigured } from '@/lib/email';
import { getTestEmailTemplate } from '@/app/email-templates/test-email';
import { z } from 'zod';

const testEmailSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * @swagger
 * /api/admin/smtp/test:
 *   post:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - SMTP
 *     summary: Send a test email
 *     description: Send a test email to verify SMTP configuration. Admin access required.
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
 *         description: Test email sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized - Admin access required
 *       400:
 *         description: Validation error or SMTP not configured
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  if (!isEmailConfigured()) {
    throw new ValidationError('SMTP is not configured');
  }

  const body = await req.json();
  const { email } = testEmailSchema.parse(body);

  const { subject, html, text } = getTestEmailTemplate(new Date());

  const success = await sendEmail({
    to: email,
    subject,
    html,
    text,
  });

  if (!success) {
    throw new ValidationError('Failed to send test email');
  }

  return NextResponse.json({
    success: true,
    message: 'Test email sent successfully',
  });
});
