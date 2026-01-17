import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';
import { sendEmail, isEmailConfigured } from '@/lib/email';
import { z } from 'zod';

const testEmailSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * POST /api/admin/smtp/test
 * Send a test email (Admin only)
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

  const success = await sendEmail({
    to: email,
    subject: '[NoteMe] Test Email',
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #111827;">NoteMe - Test Email</h1>
        <p>This is a test email from your NoteMe installation.</p>
        <p>If you received this email, your SMTP configuration is working correctly.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
        <p style="color: #6b7280; font-size: 14px;">Sent from NoteMe at ${new Date().toLocaleString()}</p>
      </div>
    `,
    text: `NoteMe - Test Email\n\nThis is a test email from your NoteMe installation.\n\nIf you received this email, your SMTP configuration is working correctly.\n\nSent from NoteMe at ${new Date().toLocaleString()}`,
  });

  if (!success) {
    throw new ValidationError('Failed to send test email');
  }

  return NextResponse.json({
    success: true,
    message: 'Test email sent successfully',
  });
});
