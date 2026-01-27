import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { differenceInDays } from 'date-fns';
import { UrgencyRules } from '@/lib/urgency';

interface UpcomingEvent {
  id: string;
  type: 'subscription' | 'document';
  name: string;
  targetDate: Date;
  daysUntil: number;
  urgency: 'danger' | 'warning' | 'success';
  amount?: number;
  currency?: string;
  category?: {
    id: string;
    name: string;
    color: string;
  };
  billingCycle?: string;
}

/**
 * @swagger
 * /api/stats/upcoming:
 *   get:
 *     tags:
 *       - Stats
 *     summary: Get upcoming events
 *     description: Get upcoming events (subscriptions and documents) sorted by date
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 5
 *         description: Number of items to return
 *     responses:
 *       200:
 *         description: Upcoming events retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       type:
 *                         type: string
 *                         enum: [subscription, document]
 *                       name:
 *                         type: string
 *                       targetDate:
 *                         type: string
 *                         format: date-time
 *                       daysUntil:
 *                         type: number
 *                       urgency:
 *                         type: string
 *                         enum: [danger, warning, success]
 *                       amount:
 *                         type: number
 *                       currency:
 *                         type: string
 *                       category:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           color:
 *                             type: string
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async (req) => {
  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get('limit') || '5', 10);

  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();

  // Get all active, non-archived subscriptions for the user
  const subscriptions = await em.find(
    SubscriptionEntity,
    { user: userId, isActive: true, isArchived: false },
    { populate: ['category'] }
  );

  // Get all documents for the user
  const documents = await em.find(DocumentEntity, { user: userId });

  const upcomingEvents: UpcomingEvent[] = [];

  // Process subscriptions
  subscriptions.forEach((sub) => {
    const daysUntil = differenceInDays(sub.nextBillingDate, new Date());
    const level = UrgencyRules.subscription(daysUntil, sub.billingCycle);
    let urgency: 'danger' | 'warning' | 'success';

    if (level === 'expired' || level === 'urgent') {
      urgency = 'danger';
    } else if (level === 'warning') {
      urgency = 'warning';
    } else {
      urgency = 'success';
    }

    upcomingEvents.push({
      id: sub.id,
      type: 'subscription',
      name: sub.name,
      targetDate: sub.nextBillingDate,
      daysUntil,
      urgency,
      amount: sub.amount,
      currency: sub.currency,
      category: sub.category
        ? {
            id: sub.category.id,
            name: sub.category.name,
            color: sub.category.color,
          }
        : undefined,
      billingCycle: sub.billingCycle,
    });
  });

  // Process documents
  documents.forEach((doc) => {
    const daysUntil = differenceInDays(doc.expiryDate, new Date());
    const level = UrgencyRules.document(daysUntil);
    let urgency: 'danger' | 'warning' | 'success';

    if (level === 'expired' || level === 'urgent') {
      urgency = 'danger';
    } else if (level === 'warning') {
      urgency = 'warning';
    } else {
      urgency = 'success';
    }

    upcomingEvents.push({
      id: doc.id,
      type: 'document',
      name: doc.name,
      targetDate: doc.expiryDate,
      daysUntil,
      urgency,
    });
  });

  // Sort by daysUntil (ascending - closest first)
  upcomingEvents.sort((a, b) => a.daysUntil - b.daysUntil);

  // Return based on limit
  const result = upcomingEvents.slice(0, limit);

  return NextResponse.json({
    success: true,
    data: result,
  });
});
