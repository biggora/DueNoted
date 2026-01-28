import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { updateSubscriptionSchema } from '@/lib/validation';
import { calculateNextBillingDate } from '@/lib/billing';
import { headers } from 'next/headers';
import { AuthError, NotFoundError, ForbiddenError } from '@/lib/errors';

/**
 * @swagger
 * /api/subscriptions/{id}:
 *   get:
 *     tags:
 *       - Subscriptions
 *     summary: Get subscription details
 *     description: Retrieve detailed information about a specific subscription
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Subscription ID
 *     responses:
 *       200:
 *         description: Subscription details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Subscription'
 *       404:
 *         description: Subscription not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Access denied
 */
export const GET = apiHandler(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const em = await getEM();
    const subscription = await em.findOne(SubscriptionEntity, { id }, { populate: ['category'] });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (subscription.user.id !== userId) {
      throw new ForbiddenError();
    }

    return NextResponse.json({
      success: true,
      data: subscription,
    });
  }
);

/**
 * @swagger
 * /api/subscriptions/{id}:
 *   patch:
 *     tags:
 *       - Subscriptions
 *     summary: Update a subscription
 *     description: Update specific fields of a subscription
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Subscription ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *               billingCycle:
 *                 type: string
 *                 enum: [daily, weekly, monthly, quarterly, semiannual, yearly]
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               categoryId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Subscription updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Subscription'
 *       404:
 *         description: Subscription not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Access denied
 *       400:
 *         description: Validation error
 */
export const PATCH = apiHandler(
  async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const body = await req.json();
    const validatedData = updateSubscriptionSchema.parse(body);

    const em = await getEM();
    const subscription = await em.findOne(SubscriptionEntity, { id });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (subscription.user.id !== userId) {
      throw new ForbiddenError();
    }

    // If billing details changed, recalculate next billing date
    if (validatedData.startDate || validatedData.billingCycle) {
      const startDate = validatedData.startDate || subscription.startDate;
      const billingCycle = validatedData.billingCycle || subscription.billingCycle;
      subscription.nextBillingDate = calculateNextBillingDate(startDate, billingCycle);
    }

    const { categoryId, ...rest } = validatedData;

    // Explicitly handle category update
    if (categoryId !== undefined) {
      if (categoryId === null) {
        subscription.category = undefined;
      } else {
        subscription.category = em.getReference(CategoryEntity, categoryId);
      }
    }

    // Update other fields
    Object.assign(subscription, rest);
    subscription.updatedAt = new Date();

    await em.flush();

    return NextResponse.json({
      success: true,
      data: subscription,
    });
  }
);

/**
 * @swagger
 * /api/subscriptions/{id}:
 *   delete:
 *     tags:
 *       - Subscriptions
 *     summary: Delete a subscription
 *     description: Permanently delete a subscription
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Subscription ID
 *     responses:
 *       200:
 *         description: Subscription deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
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

    await em.removeAndFlush(subscription);

    return NextResponse.json({
      success: true,
      message: 'Subscription deleted successfully',
    });
  }
);
