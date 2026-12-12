import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';
import { sendTestWebhook } from '@/lib/webhook';
import { z } from 'zod';

const testWebhookSchema = z.object({
  url: z.string().url().optional(),
});

/**
 * @swagger
 * /api/admin/webhook/test:
 *   post:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - Webhook
 *     summary: Send a test webhook
 *     description: Send a test webhook to verify configuration. Admin access required.
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               url:
 *                 type: string
 *                 format: uri
 *                 description: Optional URL to test. If not provided, uses configured URL.
 *     responses:
 *       200:
 *         description: Test webhook result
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
 *                     success:
 *                       type: boolean
 *                     statusCode:
 *                       type: number
 *                     responseTime:
 *                       type: number
 *                     error:
 *                       type: string
 *       401:
 *         description: Unauthorized - Admin access required
 *       400:
 *         description: Webhook not configured
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  let url: string | undefined;

  // Parse body if present
  const contentType = req.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    try {
      const body = await req.json();
      const data = testWebhookSchema.parse(body);
      url = data.url;
    } catch {
      // Ignore parse errors, proceed without URL
    }
  }

  const result = await sendTestWebhook(url);

  if (!result.success && result.error === 'No webhook URL provided') {
    throw new ValidationError(
      'Webhook URL is not configured. Please configure it first or provide a URL in the request.'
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
