import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Notification, NotificationType } from '@/entities/Notification';
import { apiHandler } from '@/lib/api-wrapper';
import { paginationSchema, validateQuery, notificationFilterSchema } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';

/**
 * GET /api/notifications
 * List notifications for the current user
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

  const filter: FilterQuery<Notification> = { user: userId as string };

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

  const [notifications, total] = await em.findAndCount(Notification, filter, {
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
 * POST /api/notifications/read-all
 * Mark all notifications as read for the current user
 */
export const POST = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();

  await em.nativeUpdate(
    Notification,
    { user: userId as string, isRead: false },
    { isRead: true, updatedAt: new Date() }
  );

  return NextResponse.json({
    success: true,
    message: 'All notifications marked as read',
  });
});
