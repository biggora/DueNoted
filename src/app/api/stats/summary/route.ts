import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUserWithScope } from '@/lib/auth-helpers';
import { addDays } from 'date-fns';
import { logger } from '@/lib/logger';

import { DocumentEntity } from '@/entities/Document.entity';

// ... existing imports

/**
 * @swagger
 * /api/stats/summary:
 *   get:
 *     tags:
 *       - Stats
 *     summary: Get dashboard summary
 *     description: Get summary statistics for the dashboard (monthly/yearly total, active subscriptions, document count)
 *     responses:
 *       200:
 *         description: Summary stats retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     monthlyTotal:
 *                       type: number
 *                     yearlyTotal:
 *                       type: number
 *                     activeCount:
 *                       type: number
 *                     documentCount:
 *                       type: number
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async () => {
  const user = await getAuthenticatedUserWithScope('stats:read');
  const userId = user.id;

  const em = await getEM();

  // Get ALL subscriptions for the user to calculate totals
  // Filtering only by user to ensure we don't miss anything that should be in the totals
  // But usually we only want active ones for the dashboard stats
  const subscriptions = await em.find(SubscriptionEntity, {
    user: userId,
    isActive: true, // Only active for monthly/yearly totals
    isArchived: false,
  });

  const inactiveCount = await em.count(SubscriptionEntity, {
    user: userId,
    isActive: false,
    isArchived: false,
  });

  const documentCount = await em.count(DocumentEntity, {
    user: userId,
  });

  const now = new Date();
  const sevenDaysFromNow = addDays(now, 7);
  const thirtyDaysFromNow = addDays(now, 30);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Urgency Counts
  const upcomingSubscriptions = await em.count(SubscriptionEntity, {
    user: userId,
    isActive: true,
    isArchived: false,
    nextBillingDate: { $gte: now, $lte: sevenDaysFromNow },
  });

  const upcomingDocuments = await em.count(DocumentEntity, {
    user: userId,
    expiryDate: { $gte: now, $lte: sevenDaysFromNow },
  });

  const actionNeededSubscriptions = await em.count(SubscriptionEntity, {
    user: userId,
    isActive: true,
    isArchived: false,
    nextBillingDate: { $gt: sevenDaysFromNow, $lte: thirtyDaysFromNow },
  });

  const actionNeededDocuments = await em.count(DocumentEntity, {
    user: userId,
    expiryDate: { $gt: sevenDaysFromNow, $lte: thirtyDaysFromNow },
  });

  const expiringDocumentCount = await em.count(DocumentEntity, {
    user: userId,
    expiryDate: { $gte: now, $lte: thirtyDaysFromNow },
  });

  const expiredDocumentCount = await em.count(DocumentEntity, {
    user: userId,
    expiryDate: { $lt: now },
  });

  const validDocumentCount = await em.count(DocumentEntity, {
    user: userId,
    expiryDate: { $gt: thirtyDaysFromNow },
  });

  let monthlyTotal = 0;
  let yearlyTotal = 0;
  let prevMonthlyTotal = 0;

  for (const sub of subscriptions) {
    let monthly = 0;
    const amount = Number(sub.amount) || 0;
    const cycle = (sub.billingCycle || 'monthly').toLowerCase();

    switch (cycle) {
      case 'daily':
        monthly = amount * 30.44;
        break;
      case 'weekly':
        monthly = (amount * 52) / 12;
        break;
      case 'monthly':
        monthly = amount;
        break;
      case 'quarterly':
        monthly = amount / 3;
        break;
      case 'semiannual':
        monthly = amount / 6;
        break;
      case 'yearly':
        monthly = amount / 12;
        break;
      default:
        // Default to monthly if unknown
        monthly = amount;
        logger.warn({ subId: sub.id, billingCycle: sub.billingCycle }, 'Unknown billing cycle');
    }

    monthlyTotal += monthly;
    yearlyTotal += monthly * 12;

    const createdAt = sub.createdAt instanceof Date ? sub.createdAt : new Date(sub.createdAt);
    if (createdAt < thirtyDaysAgo) {
      prevMonthlyTotal += monthly;
    }
  }

  const monthlyChange =
    prevMonthlyTotal > 0 ? ((monthlyTotal - prevMonthlyTotal) / prevMonthlyTotal) * 100 : 0;
  const yearlyChange = monthlyChange;

  logger.debug(
    {
      userId,
      activeCount: subscriptions.length,
      monthlyTotal,
      yearlyTotal,
    },
    'Stats Summary Completed'
  );

  return NextResponse.json({
    success: true,
    data: {
      monthlyTotal: Math.round(monthlyTotal * 100) / 100,
      yearlyTotal: Math.round(yearlyTotal * 100) / 100,
      monthlyChange: Math.round(monthlyChange * 10) / 10,
      yearlyChange: Math.round(yearlyChange * 10) / 10,
      activeCount: subscriptions.length,
      inactiveCount,
      documentCount,
      upcomingCount: upcomingSubscriptions + upcomingDocuments,
      actionNeededCount: actionNeededSubscriptions + actionNeededDocuments,
      expiringDocumentCount,
      expiredDocumentCount,
      validDocumentCount,
    },
  });
});
