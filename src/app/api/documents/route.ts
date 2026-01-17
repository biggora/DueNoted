import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Document } from '@/entities/Document';
import { User } from '@/entities/User';
import { Reminder, ReminderPriority, NotifyVia } from '@/entities/Reminder';
import { apiHandler } from '@/lib/api-wrapper';
import { createDocumentSchema, paginationSchema, validateQuery } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import { subDays } from 'date-fns';

/**
 * GET /api/documents
 * List documents with pagination and filters
 */
export const GET = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const { searchParams } = new URL(req.url);
  const { page, limit, search } = validateQuery(paginationSchema, searchParams);
  const type = searchParams.get('type');
  const sortBy = searchParams.get('sortBy') || 'expiryDate';
  const sortOrder = searchParams.get('sortOrder') === 'desc' ? QueryOrder.DESC : QueryOrder.ASC;

  const em = await getEM();

  const filter: FilterQuery<Document> = { user: userId as string };

  if (search) {
    filter.name = { $like: `%${search}%` };
  }

  if (type) {
    filter.type = type as Document['type'];
  }

  const [documents, total] = await em.findAndCount(Document, filter, {
    limit,
    offset: (page - 1) * limit,
    orderBy: { [sortBy]: sortOrder },
  });

  return NextResponse.json({
    success: true,
    data: documents,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * POST /api/documents
 * Create a new document
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const body = await req.json();
  const validatedData = createDocumentSchema.parse(body);

  const em = await getEM();

  // Get user for default reminder days
  const user = await em.findOne(User, { id: userId });
  const defaultReminderDays = user?.defaultReminderDays || [30, 7, 1];

  const document = em.create(Document, {
    ...validatedData,
    user: userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as Document);

  await em.persistAndFlush(document);

  // Auto-create reminders based on user's default reminder days
  const expiryDate = new Date(validatedData.expiryDate);
  for (const daysBefore of defaultReminderDays) {
    const dueDate = subDays(expiryDate, daysBefore);

    // Only create reminder if due date is in the future
    if (dueDate > new Date()) {
      const reminder = em.create(Reminder, {
        user: userId,
        title: `${document.name} - ${daysBefore} ${daysBefore === 1 ? 'day' : 'days'} before expiry`,
        dueDate,
        priority:
          daysBefore <= 3
            ? ReminderPriority.HIGH
            : daysBefore <= 7
              ? ReminderPriority.MEDIUM
              : ReminderPriority.LOW,
        entityType: 'document',
        entityId: document.id,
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

  return NextResponse.json({ success: true, data: document }, { status: 201 });
});
