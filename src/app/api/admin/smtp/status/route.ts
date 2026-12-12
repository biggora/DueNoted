import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { isEmailConfigured } from '@/lib/email';

/**
 * @swagger
 * /api/admin/smtp/status:
 *   get:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - SMTP
 *     summary: Get SMTP configuration status
 *     description: Check if SMTP is configured and get current settings (masked). Admin access required.
 *     responses:
 *       200:
 *         description: SMTP status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     configured:
 *                       type: boolean
 *                     host:
 *                       type: string
 *                     port:
 *                       type: number
 *                     user:
 *                       type: string
 *       401:
 *         description: Unauthorized - Admin access required
 */
export const GET = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  const configured = isEmailConfigured();

  return NextResponse.json({
    success: true,
    data: {
      configured,
      ...(configured && {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        user: process.env.SMTP_USER?.replace(/(.{2}).*(@.*)/, '$1***$2'),
      }),
    },
  });
});
