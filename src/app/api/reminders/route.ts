import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Reminder } from '@/entities/Reminder';
import { apiHandler } from '@/lib/api-wrapper';
import { createReminderSchema, paginationSchema, validateQuery } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';

/**
 * GET /api/reminders
 * List reminders with filters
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

  const filter: FilterQuery<Reminder> = { user: userId as string };

  if (search) {
    filter.title = { $like: `%${search}%` };
  }

  if (priority) {
    filter.priority = priority as Reminder['priority'];
  }

  if (completed === 'true') {
    filter.isCompleted = true;
  } else if (completed === 'false') {
    filter.isCompleted = false;
  }

  const [reminders, total] = await em.findAndCount(Reminder, filter, {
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
 * POST /api/reminders
 * Create a new reminder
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

  const reminder = em.create(Reminder, {
    ...validatedData,
    user: userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as Reminder);

  await em.persistAndFlush(reminder);

  return NextResponse.json({ success: true, data: reminder }, { status: 201 });
});
