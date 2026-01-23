import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { NotificationEntity, NotificationType } from '@/entities/Notification.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { paginationSchema, validateQuery, notificationFilterSchema } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';

/**
 * @swagger
 * /api/notifications:
 *   get:
 *     tags:
 *       - Notifications
 *     summary: List notifications
 *     description: List notifications for the current user
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [info, warning, danger]
 *         description: Filter by notification type
 *       - in: query
 *         name: isRead
 *         schema:
 *           type: boolean
 *         description: Filter by read status
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Notifications retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Notification'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const { searchParams } = new URL(req.url);
  const { page, limit } = validateQuery(paginationSchema, searchParams);
  const { type, isRead } = validateQuery(notificationFilterSchema, searchParams);
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? QueryOrder.ASC : QueryOrder.DESC;

  const em = await getEM();

  const filter: FilterQuery<NotificationEntity> = { user: userId as string };

  if (type) {
    // Map string type to NotificationType enum
    const typeMap: Record<string, NotificationType> = {
      info: NotificationType.INFO,
      warning: NotificationType.WARNING,
      danger: NotificationType.DANGER,
    };
    filter.type = typeMap[type];
  }

  if (isRead !== undefined) {
    filter.isRead = isRead;
  }

  const [notifications, total] = await em.findAndCount(NotificationEntity, filter, {
    limit,
    offset: (page - 1) * limit,
    orderBy: { createdAt: sortOrder },
    populate: ['reminder'],
  });

  return NextResponse.json({
    success: true,
    data: notifications,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * @swagger
 * /api/notifications:
 *   post:
 *     tags:
 *       - Notifications
 *     summary: Mark all notifications as read
 *     description: Mark all notifications as read for the current user
 *     responses:
 *       200:
 *         description: Notifications marked as read successfully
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
