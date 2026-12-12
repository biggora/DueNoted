import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';
import { sendTestAppriseNotification } from '@/lib/apprise';
import { z } from 'zod';

const testAppriseSchema = z.object({
  url: z.string().url().optional(),
  urls: z.string().optional(),
});

/**
 * @swagger
 * /api/admin/apprise/test:
 *   post:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - Apprise
 *     summary: Send a test Apprise notification
 *     description: Send a test Apprise notification to verify configuration. Admin access required.
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               url:
 *                 type: string
 *                 format: uri
 *                 description: Optional Apprise API URL to test.
 *               urls:
 *                 type: string
 *                 description: Optional destination URLs to test.
 *     responses:
 *       200:
 *         description: Test result
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  let url: string | undefined;
  let urls: string | undefined;

  const contentType = req.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    try {
      const body = await req.json();
      const data = testAppriseSchema.parse(body);
      url = data.url;
      urls = data.urls;
    } catch {
      // Ignore parse errors
    }
  }

  const result = await sendTestAppriseNotification(url, urls);

  if (!result.success && result.error === 'No Apprise API URL provided') {
    throw new ValidationError(
      'Apprise API URL is not configured. Please configure it first or provide a URL in the request.'
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      success: result.success,
      statusCode: result.statusCode,
      responseTime: result.responseTime,
      error: result.error,
    },
  });
});
