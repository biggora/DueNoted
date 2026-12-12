import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUserWithScope } from '@/lib/auth-helpers';

interface CategoryStats {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string | null;
  isSystem: boolean;
  monthlyTotal: number;
  yearlyTotal: number;
  count: number;
}

/**
 * @swagger
 * /api/stats/by-category:
 *   get:
 *     tags:
 *       - Stats
 *     summary: Get category statistics
 *     description: Get spending statistics grouped by category for the current user
 *     responses:
 *       200:
 *         description: Statistics retrieved successfully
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
 *                       categoryId:
 *                         type: string
 *                       categoryName:
 *                         type: string
 *                       categoryColor:
 *                         type: string
 *                       categoryIcon:
 *                         type: string
 *                         nullable: true
 *                       isSystem:
 *                         type: boolean
 *                       monthlyTotal:
 *                         type: number
 *                       yearlyTotal:
 *                         type: number
 *                       count:
 *                         type: number
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async () => {
  const user = await getAuthenticatedUserWithScope('stats:read');
  const userId = user.id;

  const em = await getEM();

  // Get all active, non-archived subscriptions for the user
  const subscriptions = await em.find(
    SubscriptionEntity,
    {
      user: userId,
      isActive: true,
      isArchived: false,
    },
    {
      populate: ['category'],
    }
  );

  // Get system categories and the user's own categories
  const categories = await em.find(CategoryEntity, {
    $or: [{ isSystem: true }, { user: userId }],
  });

  // Create category map
  const categoryMap = new Map<string, CategoryStats>();

  categories.forEach((cat) => {
    categoryMap.set(cat.id, {
      categoryId: cat.id,
      categoryName: cat.name,
      categoryColor: cat.color,
      categoryIcon: cat.icon || null,
      isSystem: cat.isSystem,
      monthlyTotal: 0,
      yearlyTotal: 0,
      count: 0,
    });
  });

  // Calculate totals per category
  subscriptions.forEach((sub) => {
    let monthly = 0;
    const amount = Number(sub.amount) || 0;
    const cycle = (sub.billingCycle || 'monthly').toLowerCase();

    switch (cycle) {
      case 'daily':
        monthly = amount * 30.44; // Average month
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
        monthly = amount;
        break;
    }

    const categoryId = sub.category?.id || 'uncategorized';

    if (!categoryMap.has(categoryId)) {
      categoryMap.set(categoryId, {
        categoryId,
        categoryName: 'Uncategorized',
        categoryColor: '#6B7280',
        categoryIcon: '📦',
        isSystem: true,
        monthlyTotal: 0,
        yearlyTotal: 0,
        count: 0,
      });
    }

    const stats = categoryMap.get(categoryId)!;
    stats.monthlyTotal += monthly;
    stats.yearlyTotal += monthly * 12;
    stats.count += 1;
  });

  // Convert map to array and sort by monthly total (descending)
  const result = Array.from(categoryMap.values()).sort((a, b) => b.monthlyTotal - a.monthlyTotal);

  return NextResponse.json({
    success: true,
    data: result.map((item) => ({
      ...item,
      monthlyTotal: Math.round(item.monthlyTotal * 100) / 100,
      yearlyTotal: Math.round(item.yearlyTotal * 100) / 100,
    })),
  });
});
