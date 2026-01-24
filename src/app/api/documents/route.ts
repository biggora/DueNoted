import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { DocumentEntity } from '@/entities/Document.entity';
import { ReminderEntity, ReminderPriority, NotifyVia } from '@/entities/Reminder.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { createDocumentSchema, paginationSchema, validateQuery } from '@/lib/validation';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import { subDays } from 'date-fns';
import { getDocumentLeadTimeDays } from '@/config';

import { getAuthenticatedUser } from '@/lib/auth-helpers';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { ForbiddenError } from '@/lib/errors';

/**
 * @swagger
 * /api/documents:
 *   get:
 *     tags:
 *       - Documents
 *     summary: List documents
 *     description: Retrieve a list of documents with pagination and filtering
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
 *         name: type
 *         schema:
 *           type: string
 *         description: Filter by document type
 *     responses:
 *       200:
 *         description: List of documents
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
 *       - Documents
 *     summary: Create document
 *     description: Create a new document
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - type
 *               - expiryDate
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *               expiryDate:
 *                 type: string
 *                 format: date-time
 *               documentNumber:
 *                 type: string
 *               issuingAuthority:
 *                 type: string
 *               issueDate:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Document created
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
  const { page, limit, search } = validateQuery(paginationSchema, searchParams);
  const type = searchParams.get('type');
  const sortBy = searchParams.get('sortBy') || 'expiryDate';
  const sortOrder = searchParams.get('sortOrder') === 'desc' ? QueryOrder.DESC : QueryOrder.ASC;

  const em = await getEM();

  const filter: FilterQuery<DocumentEntity> = { user: userId as string };

  if (search) {
    filter.name = { $like: `%${search}%` };
  }

  if (type) {
    filter.type = type as DocumentEntity['type'];
  }

  const [documents, total] = await em.findAndCount(DocumentEntity, filter, {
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
  const user = await getAuthenticatedUser();
  const userId = user.id;

  if (user.permission && user.permission === ApiKeyPermission.READ_ONLY) {
    throw new ForbiddenError('Read-only API key');
  }

  const body = await req.json();
  const validatedData = createDocumentSchema.parse(body);

  const em = await getEM();

  const document = em.create(DocumentEntity, {
    ...validatedData,
    user: userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as DocumentEntity);

  await em.persist(document).flush();

  // Create reminder if reminderLeadTime is set
  if (validatedData.reminderLeadTime) {
    const expiryDate = new Date(validatedData.expiryDate);
    const daysBefore = getDocumentLeadTimeDays(validatedData.reminderLeadTime);
    const dueDate = subDays(expiryDate, daysBefore);

    // Only create reminder if due date is in the future
    if (dueDate > new Date()) {
      const reminder = em.create(ReminderEntity, {
        user: userId,
        title: `${document.name} - reminder before expiry`,
        dueDate,
        priority:
          daysBefore <= 7
            ? ReminderPriority.HIGH
            : daysBefore <= 30
              ? ReminderPriority.MEDIUM
              : ReminderPriority.LOW,
        entityType: 'document',
        entityId: document.id,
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

  return NextResponse.json({ success: true, data: document }, { status: 201 });
});
