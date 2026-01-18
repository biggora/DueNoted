import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Subscription } from '@/entities/Subscription';
import { User } from '@/entities/User';
import { Reminder, ReminderPriority, NotifyVia } from '@/entities/Reminder';
import { apiHandler } from '@/lib/api-wrapper';
import { createSubscriptionSchema } from '@/lib/validation';
import { calculateNextBillingDate } from '@/lib/billing';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { QueryOrder, FilterQuery } from '@mikro-orm/core';
import { subDays } from 'date-fns';
import { NEXT_BILLING_DATE, ITEMS_PER_PAGE } from '@/lib/constants';

/**
 * @swagger
 * /api/subscriptions:
 *   get:
 *     tags:
 *       - Subscriptions
 *     summary: List subscriptions
 *     description: Retrieve a list of subscriptions with pagination and filtering
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *         description: Filter by category ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, all]
 *         description: Filter by status
 *       - in: query
 *         name: archived
 *         schema:
 *           type: string
 *           enum: [true, false, all]
 *         description: Filter by archive status
 *     responses:
 *       200:
 *         description: List of subscriptions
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
 *                 pagination:
 *                   type: object
 *   post:
 *     tags:
 *       - Subscriptions
 *     summary: Create subscription
 *     description: Create a new subscription
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - amount
 *               - currency
 *               - billingCycle
 *               - startDate
 *             properties:
 *               name:
 *                 type: string
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *               billingCycle:
 *                 type: string
 *                 enum: [daily, weekly, monthly, quarterly, yearly]
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               categoryId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Subscription created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 */
export const GET = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || ITEMS_PER_PAGE.toString());
  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('categoryId');
  const status = searchParams.get('status'); // active, inactive, all
  const archived = searchParams.get('archived'); // true, false, or null for all
  const sortBy = searchParams.get('sortBy') || NEXT_BILLING_DATE;
  const sortOrder = searchParams.get('sortOrder') === 'desc' ? QueryOrder.DESC : QueryOrder.ASC;

  const em = await getEM();

  const filter: FilterQuery<Subscription> = { user: userId as string };

  if (search) {
    filter.name = { $like: `%${search}%` };
  }

  if (categoryId) {
    filter.category = categoryId;
  }

  if (status === 'active') {
    filter.isActive = true;
  } else if (status === 'inactive') {
    filter.isActive = false;
  }

  // Filter by archived status (default: exclude archived)
  if (archived === 'true') {
    filter.isArchived = true;
  } else if (archived === 'false' || archived === null) {
    filter.isArchived = false;
  }
  // If archived is 'all', don't filter by isArchived

  const [subscriptions, total] = await em.findAndCount(Subscription, filter, {
    populate: ['category'],
    limit,
    offset: (page - 1) * limit,
    orderBy: { [sortBy]: sortOrder },
  });

  return NextResponse.json({
    success: true,
    data: subscriptions,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * POST /api/subscriptions
 * Create a new subscription
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const body = await req.json();
  const validatedData = createSubscriptionSchema.parse(body);

  const em = await getEM();

  // Get user for default reminder days
  const user = await em.findOne(User, { id: userId });
  const defaultReminderDays = user?.defaultReminderDays || [30, 7, 1];

  // Calculate next billing date
  const nextBillingDate = calculateNextBillingDate(
    validatedData.startDate,
    validatedData.billingCycle
  );

  const subscription = em.create(Subscription, {
    ...validatedData,
    user: userId,
    nextBillingDate,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as Subscription);

  await em.persistAndFlush(subscription);

  // Auto-create reminders based on user's default reminder days
  for (const daysBefore of defaultReminderDays) {
    const dueDate = subDays(nextBillingDate, daysBefore);

    // Only create reminder if due date is in the future
    if (dueDate > new Date()) {
      const reminder = em.create(Reminder, {
        user: userId,
        title: `${subscription.name} - ${daysBefore} ${daysBefore === 1 ? 'day' : 'days'} before billing`,
        dueDate,
        priority:
          daysBefore <= 3
            ? ReminderPriority.HIGH
            : daysBefore <= 7
              ? ReminderPriority.MEDIUM
              : ReminderPriority.LOW,
        entityType: 'subscription',
        entityId: subscription.id,
        notifyVia: NotifyVia.APP,
        isEnabled: true,
        daysBefore,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Reminder);

      em.persist(reminder);
    }
  }

  await em.flush();

  return NextResponse.json(
    {
      success: true,
      data: subscription,
    },
    { status: 201 }
  );
});
