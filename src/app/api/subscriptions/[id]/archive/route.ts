import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError, ForbiddenError } from '@/lib/errors';

/**
 * @swagger
 * /api/subscriptions/{id}/archive:
 *   post:
 *     tags:
 *       - Subscriptions
 *     summary: Archive subscription
 *     description: Archive a subscription (soft delete)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Subscription ID
 *     responses:
 *       200:
 *         description: Subscription archived successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Subscription'
 *       404:
 *         description: Subscription not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Access denied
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
    const subscription = await em.findOne(SubscriptionEntity, { id });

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
 * @swagger
 * /api/subscriptions/{id}/archive:
 *   delete:
 *     tags:
 *       - Subscriptions
 *     summary: Restore subscription
 *     description: Unarchive (restore) a subscription
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Subscription ID
 *     responses:
 *       200:
 *         description: Subscription restored successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Subscription'
 *       404:
 *         description: Subscription not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Access denied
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
    const subscription = await em.findOne(SubscriptionEntity, { id });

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
