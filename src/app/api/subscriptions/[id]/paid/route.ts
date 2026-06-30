import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUserWithScope } from '@/lib/auth-helpers';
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
    const user = await getAuthenticatedUserWithScope('subscriptions:update');
    const userId = user.id;

    const subscriptionService = new SubscriptionService();
    const subscription = await subscriptionService.markAsPaid(id, userId);

    return NextResponse.json({
      success: true,
      data: subscription,
    });
  }
);
