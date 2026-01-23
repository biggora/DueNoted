import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { ReminderEntity } from '@/entities/Reminder.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { createReminderSchema, paginationSchema, validateQuery } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';

/**
 * @swagger
 * /api/reminders:
 *   get:
 *     tags:
 *       - Reminders
 *     summary: List reminders
 *     description: List reminders with optional filters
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
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by title
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high]
 *         description: Filter by priority
 *       - in: query
 *         name: completed
 *         schema:
 *           type: boolean
 *         description: Filter by completion status
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: dueDate
 *         description: Sort field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Reminders retrieved successfully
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
 *                     $ref: '#/components/schemas/Reminder'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const { searchParams } = new URL(req.url);
  const { page, limit, search } = validateQuery(paginationSchema, searchParams);
  const priority = searchParams.get('priority');
  const completed = searchParams.get('completed');
  const sortBy = searchParams.get('sortBy') || 'dueDate';
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? QueryOrder.ASC : QueryOrder.DESC;

  const em = await getEM();

  const filter: FilterQuery<ReminderEntity> = { user: userId as string };

  if (search) {
    filter.title = { $like: `%${search}%` };
  }

  if (priority) {
    filter.priority = priority as ReminderEntity['priority'];
  }

  if (completed === 'true') {
    filter.isCompleted = true;
  } else if (completed === 'false') {
    filter.isCompleted = false;
  }

  const [reminders, total] = await em.findAndCount(ReminderEntity, filter, {
    limit,
    offset: (page - 1) * limit,
    orderBy: { [sortBy]: sortOrder },
  });

  return NextResponse.json({
    success: true,
    data: reminders,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * @swagger
 * /api/reminders:
 *   post:
 *     tags:
 *       - Reminders
 *     summary: Create reminder
 *     description: Create a new reminder
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - dueDate
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high]
 *               reminderRepeat:
 *                 type: string
 *     responses:
 *       201:
 *         description: Reminder created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Reminder'
 *       401:
 *         description: Unauthorized
 *       400:
 *         description: Validation error
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const body = await req.json();
  const validatedData = createReminderSchema.parse(body);

  const em = await getEM();

  const reminder = em.create(ReminderEntity, {
    ...validatedData,
    user: userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as ReminderEntity);

  await em.persistAndFlush(reminder);

  return NextResponse.json({ success: true, data: reminder }, { status: 201 });
});
