import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { NotificationEntity } from '@/entities/Notification.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';
import { markNotificationReadSchema, validateBody } from '@/lib/validation';

/**
 * @swagger
 * /api/notifications/{id}/read:
 *   patch:
 *     tags:
 *       - Notifications
 *     summary: Mark notification as read
 *     description: Mark a specific notification as read
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Notification ID
 *     responses:
 *       200:
 *         description: Notification marked as read
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Notification'
 *       404:
 *         description: Notification not found
 *       401:
 *         description: Unauthorized
 */
export const PATCH = apiHandler(
  async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const { isRead } = validateBody(markNotificationReadSchema, body);

    const em = await getEM();

    const notification = await em.findOne(NotificationEntity, {
      id,
      user: userId as string,
    });

    if (!notification) {
      throw new NotFoundError('Notification not found');
    }

    notification.isRead = isRead;
    notification.updatedAt = new Date();

    await em.persist(notification).flush();

    return NextResponse.json({
      success: true,
      data: notification,
    });
  }
);
