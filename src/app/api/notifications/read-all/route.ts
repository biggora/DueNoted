import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { NotificationEntity } from '@/entities/Notification.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUserWithScope } from '@/lib/auth-helpers';

/**
 * @swagger
 * /api/notifications/read-all:
 *   post:
 *     tags:
 *       - Notifications
 *     summary: Mark all notifications as read
 *     description: Mark all unread notifications for the current user as read
 *     responses:
 *       200:
 *         description: All notifications marked as read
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
  const user = await getAuthenticatedUserWithScope('notifications:update');
  const userId = user.id;

  const em = await getEM();

  await em.nativeUpdate(
    NotificationEntity,
    { user: userId as string, isRead: false },
    { isRead: true, updatedAt: new Date() }
  );

  return NextResponse.json({
    success: true,
    message: 'All notifications marked as read',
  });
});
