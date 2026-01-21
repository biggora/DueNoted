import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Subscription } from '@/entities/Subscription';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { addDays } from 'date-fns';
import { logger } from '@/lib/logger';

import { Document } from '@/entities/Document';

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
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();

  // Get all active, non-archived subscriptions for the user
  const subscriptions = await em.find(Subscription, {
    user: userId,
    isActive: true,
    isArchived: false,
  });

  logger.debug(
    {
      userId,
      found: subscriptions.length,
      firstStatus: subscriptions[0]?.isActive,
      filter: { isActive: true, isArchived: false },
    },
    'Stats Debug'
  );

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const thirtyDaysFromNow = addDays(now, 30);

  const documentCount = await em.count(Document, {
    user: userId,
  });

  const inactiveCount = await em.count(Subscription, {
    user: userId,
    isActive: false,
    isArchived: false,
  });

  const expiringDocumentCount = await em.count(Document, {
    user: userId,
    expiryDate: { $gte: now, $lte: thirtyDaysFromNow },
  });

  const expiredDocumentCount = await em.count(Document, {
    user: userId,
    expiryDate: { $lt: now },
  });

  const validDocumentCount = await em.count(Document, {
    user: userId,
    expiryDate: { $gt: thirtyDaysFromNow },
  });

  let monthlyTotal = 0;
  let yearlyTotal = 0;
  let prevMonthlyTotal = 0;

  subscriptions.forEach((sub) => {
    let monthly = 0;

    switch (sub.billingCycle) {
      case 'daily':
        monthly = sub.amount * 30.44;
        break;
      case 'weekly':
        monthly = (sub.amount * 52) / 12;
        break;
      case 'monthly':
        monthly = sub.amount;
        break;
      case 'quarterly':
        monthly = sub.amount / 3;
        break;
      case 'yearly':
        monthly = sub.amount / 12;
        break;
    }

    monthlyTotal += monthly;
    yearlyTotal += monthly * 12;

    // Estimate what was active 30 days ago
    // If it was created more than 30 days ago, it was likely active then
    if (sub.createdAt < thirtyDaysAgo) {
      prevMonthlyTotal += monthly;
    }
  });

  const monthlyChange =
    prevMonthlyTotal > 0 ? ((monthlyTotal - prevMonthlyTotal) / prevMonthlyTotal) * 100 : 0;
  const yearlyChange = monthlyChange; // Since yearly is just monthly * 12 in our calc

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
      expiringDocumentCount,
      expiredDocumentCount,
      validDocumentCount,
    },
  });
});
