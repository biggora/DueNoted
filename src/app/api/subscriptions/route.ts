import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { ReminderEntity, ReminderPriority, NotifyVia } from '@/entities/Reminder.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { createSubscriptionSchema } from '@/lib/validation';
import { calculateNextBillingDate } from '@/lib/billing';
import { QueryOrder, FilterQuery } from '@mikro-orm/core';
import { subDays } from 'date-fns';
import { NEXT_BILLING_DATE, ITEMS_PER_PAGE } from '@/lib/constants';

import { getAuthenticatedUser } from '@/lib/auth-helpers';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { ForbiddenError } from '@/lib/errors';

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
 *                 enum: [daily, weekly, monthly, quarterly, semiannual, yearly]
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
 *  */
export const GET = apiHandler(async (req: Request) => {
  const user = await getAuthenticatedUser();
  const userId = user.id;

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

  const filter: FilterQuery<SubscriptionEntity> = { user: userId as string };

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

  const [subscriptions, total] = await em.findAndCount(SubscriptionEntity, filter, {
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
  const user = await getAuthenticatedUser();
  const userId = user.id;

  if (user.permission && user.permission === ApiKeyPermission.READ_ONLY) {
    throw new ForbiddenError('Read-only API key');
  }

  const body = await req.json();
  const validatedData = createSubscriptionSchema.parse(body);

  const em = await getEM();

  // Calculate next billing date
  const nextBillingDate = calculateNextBillingDate(
    validatedData.startDate,
    validatedData.billingCycle
  );

  const { categoryId, ...rest } = validatedData;

  const subscription = em.create(SubscriptionEntity, {
    ...rest,
    user: userId,
    nextBillingDate,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as SubscriptionEntity);

  if (categoryId) {
    subscription.category = em.getReference(CategoryEntity, categoryId);
  } else if (categoryId === null) {
    subscription.category = undefined;
  }

  await em.persist(subscription).flush();

  // Create reminder if reminderLeadTime is set
  if (validatedData.reminderLeadTime) {
    const daysBefore = validatedData.reminderLeadTime;
    const dueDate = subDays(nextBillingDate, daysBefore);

    // Only create reminder if due date is in the future
    if (dueDate > new Date()) {
      const reminder = em.create(ReminderEntity, {
        user: userId,
        title: `${subscription.name} - reminder before billing`,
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
        isActive: true,
        reminderLeadTime: daysBefore,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as ReminderEntity);

      em.persist(reminder);
      await em.flush();
    }
  }

  return NextResponse.json(
    {
      success: true,
      data: subscription,
    },
    { status: 201 }
  );
});
