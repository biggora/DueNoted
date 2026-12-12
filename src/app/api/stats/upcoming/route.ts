import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUserWithScope } from '@/lib/auth-helpers';
import { getUpcomingItems } from '@/lib/stats/upcoming';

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

  const user = await getAuthenticatedUserWithScope('stats:read');

  const em = await getEM();

  return NextResponse.json({
    success: true,
    data: await getUpcomingItems(em, user.id, { limit }),
  });
});
