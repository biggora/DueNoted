import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Notification } from '@/entities/Notification';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';

/**
 * PATCH /api/notifications/:id/read
 * Mark a notification as read
 */
export const PATCH = apiHandler(
  async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const { id } = await params;
    const em = await getEM();

    const notification = await em.findOne(Notification, {
      id,
      user: userId as string,
    });

    if (!notification) {
      throw new NotFoundError('Notification not found');
    }

    notification.isRead = true;
    notification.updatedAt = new Date();

    await em.persistAndFlush(notification);

    return NextResponse.json({
      success: true,
      data: notification,
    });
  }
);
