import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { SubscriptionService } from '@/database/services/SubscriptionService';

/**
 * @swagger
 * /api/subscriptions/{id}/paid:
 *   patch:
 *     tags:
 *       - Subscriptions
 *     summary: Mark a subscription as paid
 *     description: Advances the next billing date for a subscription and updates associated reminders
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Subscription ID
 *     responses:
 *       200:
 *         description: Subscription marked as paid successfully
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
export const PATCH = apiHandler(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const subscriptionService = new SubscriptionService();
    const subscription = await subscriptionService.markAsPaid(id, userId);

    return NextResponse.json({
      success: true,
      data: subscription,
    });
  }
);
