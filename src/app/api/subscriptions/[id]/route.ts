import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Subscription } from '@/entities/Subscription';
import { apiHandler } from '@/lib/api-wrapper';
import { updateSubscriptionSchema } from '@/lib/validation';
import { calculateNextBillingDate } from '@/lib/billing';
import { headers } from 'next/headers';
import { AuthError, NotFoundError, ForbiddenError } from '@/lib/errors';

/**
 * GET /api/subscriptions/:id
 * Get subscription details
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
    const subscription = await em.findOne(Subscription, { id }, { populate: ['category'] });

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
 * PATCH /api/subscriptions/:id
 * Update a subscription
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
    const subscription = await em.findOne(Subscription, { id });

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

    Object.assign(subscription, validatedData);
    subscription.updatedAt = new Date();

    await em.flush();

    return NextResponse.json({
      success: true,
      data: subscription,
    });
  }
);

/**
 * DELETE /api/subscriptions/:id
 * Delete a subscription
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

    await em.removeAndFlush(subscription);

    return NextResponse.json({
      success: true,
      message: 'Subscription deleted successfully',
    });
  }
);
