import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { NotificationEntity } from '@/entities/Notification.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';

/**
 * @swagger
 * /api/notifications/clear-all:
 *   post:
 *     tags:
 *       - Notifications
 *     summary: Clear all notifications
 *     description: Delete all notifications for the current user
 *     responses:
 *       200:
 *         description: All notifications cleared successfully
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
 *         description: Unauthorized
 */
export const POST = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();

  await em.nativeDelete(NotificationEntity, { user: userId as string });

  return NextResponse.json({
    success: true,
    message: 'All notifications cleared',
  });
});
