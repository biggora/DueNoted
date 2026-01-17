import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Subscription } from '@/entities/Subscription';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError, ForbiddenError } from '@/lib/errors';

/**
 * POST /api/subscriptions/:id/archive
 * Archive a subscription
 */
export const POST = apiHandler(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const em = await getEM();
    const subscription = await em.findOne(Subscription, { id });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (subscription.user.id !== userId) {
      throw new ForbiddenError();
    }

    subscription.isArchived = true;
    subscription.archivedAt = new Date();
    subscription.isActive = false;
    subscription.updatedAt = new Date();

    await em.flush();

    return NextResponse.json({
      success: true,
      message: 'Subscription archived successfully',
      data: subscription,
    });
  }
);

/**
 * DELETE /api/subscriptions/:id/archive
 * Unarchive (restore) a subscription
 */
export const DELETE = apiHandler(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const em = await getEM();
    const subscription = await em.findOne(Subscription, { id });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (subscription.user.id !== userId) {
      throw new ForbiddenError();
    }

    subscription.isArchived = false;
    subscription.archivedAt = undefined;
    subscription.isActive = true;
    subscription.updatedAt = new Date();

    await em.flush();

    return NextResponse.json({
      success: true,
      message: 'Subscription restored successfully',
      data: subscription,
    });
  }
);
