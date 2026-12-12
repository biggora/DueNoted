import { NextResponse } from 'next/server';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { createSubscriptionSchema, paginationSchema, validateQuery } from '@/lib/validation';
import { calculateNextBillingDate } from '@/lib/billing';
import { NEXT_BILLING_DATE } from '@/lib/constants';
import { getAuthenticatedUserWithScope } from '@/lib/auth-helpers';
import { hasScope } from '@/lib/api-scopes';
import { NotFoundError, ForbiddenError } from '@/lib/errors';
import type { EntityManager } from '@mikro-orm/core';

const METADATA_HEADER = 'Agent metadata:';
const DATE_ONLY_TIME_SUFFIX = 'T12:00:00.000Z';

type SubscriptionInput = ReturnType<typeof createSubscriptionSchema.parse>;

function parseDateOnlyAsUtcNoon(dateOnly: string): Date {
  return new Date(`${dateOnly}${DATE_ONLY_TIME_SUFFIX}`);
}

function stripMetadataBlock(notes?: string): string | undefined {
  if (!notes) return undefined;

  const markerIndex = notes.indexOf(`\n\n${METADATA_HEADER}`);
  const cleanNotes = (markerIndex >= 0 ? notes.slice(0, markerIndex) : notes).trim();

  return cleanNotes || undefined;
}

function buildStructuredNotes(
  notes: string | undefined,
  metadata: {
    source?: string;
    evidenceUrl?: string;
    messageIds?: string[];
  }
): string | undefined {
  const cleanNotes = stripMetadataBlock(notes);
  const metadataLines = [
    metadata.source ? `- Source: ${metadata.source}` : undefined,
    metadata.evidenceUrl ? `- Evidence URL: ${metadata.evidenceUrl}` : undefined,
    metadata.messageIds?.length ? `- Message IDs: ${metadata.messageIds.join(', ')}` : undefined,
  ].filter((line): line is string => Boolean(line));

  if (!metadataLines.length) {
    return cleanNotes;
  }

  return [cleanNotes, [METADATA_HEADER, ...metadataLines].join('\n')].filter(Boolean).join('\n\n');
}

function resolveSubscriptionDates(input: SubscriptionInput): {
  startDate: Date;
  nextBillingDate: Date;
} {
  const explicitNextBillingDate =
    input.nextBillingDate ??
    (input.billingDate ? parseDateOnlyAsUtcNoon(input.billingDate) : undefined);

  const startDate = input.startDate ?? explicitNextBillingDate;

  if (!startDate) {
    throw new Error('Subscription date resolution failed');
  }

  return {
    startDate,
    nextBillingDate:
      explicitNextBillingDate ?? calculateNextBillingDate(startDate, input.billingCycle),
  };
}

async function resolveOwnedCategory(
  em: EntityManager,
  categoryId: string,
  userId: string
): Promise<CategoryEntity> {
  const category = await em.findOne(CategoryEntity, { id: categoryId });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  if (!category.isSystem && category.user?.id !== userId) {
    throw new ForbiddenError();
  }

  return category;
}

function toApiSubscription(subscription: SubscriptionEntity) {
  return {
    ...subscription,
    amount: subscription.amountUnknown ? null : subscription.amount,
  };
}

function normalizeSubscriptionInput(input: SubscriptionInput) {
  const amountUnknown = input.amountUnknown === true || input.amount === null;
  const { startDate, nextBillingDate } = resolveSubscriptionDates(input);

  return {
    name: input.name,
    description: input.description,
    categoryId: input.categoryId,
    amount: amountUnknown ? 0 : input.amount!,
    amountUnknown,
    currency: input.currency,
    billingCycle: input.billingCycle,
    startDate,
    nextBillingDate,
    isActive: input.isActive,
    url: input.url,
    notes: buildStructuredNotes(input.notes, {
      source: input.source,
      evidenceUrl: input.evidenceUrl,
      messageIds: input.messageIds,
    }),
    reminderLeadTime: input.reminderLeadTime ?? undefined,
    reminderRepeat: input.reminderRepeat ?? undefined,
  };
}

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
 *                     $ref: '#/components/schemas/Subscription'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *   post:
 *     tags:
 *       - Subscriptions
 *     summary: Create or upsert a subscription
 *     description: Create a subscription, validate it with dry-run mode, or update an existing same-name non-archived subscription when upsert is enabled.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - currency
 *               - billingCycle
 *             properties:
 *               name:
 *                 type: string
 *               amount:
 *                 type: number
 *                 nullable: true
 *                 description: Positive amount when known. Use null with amountUnknown when the amount is not known yet.
 *               amountUnknown:
 *                 type: boolean
 *               currency:
 *                 type: string
 *               billingCycle:
 *                 type: string
 *                 enum: [daily, weekly, monthly, quarterly, semiannual, yearly]
 *               startDate:
 *                 type: string
 *                 format: date-time
 *                 description: Optional when nextBillingDate or billingDate is provided.
 *               nextBillingDate:
 *                 type: string
 *                 format: date-time
 *               billingDate:
 *                 type: string
 *                 pattern: '^\d{4}-\d{2}-\d{2}$'
 *                 description: Timezone-neutral due date preserved as the intended calendar date in API responses.
 *               categoryId:
 *                 type: string
 *                 nullable: true
 *               source:
 *                 type: string
 *               evidenceUrl:
 *                 type: string
 *                 format: uri
 *               messageIds:
 *                 type: array
 *                 items:
 *                   type: string
 *               dryRun:
 *                 type: boolean
 *               upsert:
 *                 type: boolean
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
 *                 created:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Subscription'
 *       200:
 *         description: Dry-run result or upserted subscription
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 dryRun:
 *                   type: boolean
 *                 created:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Subscription'
 */
export const GET = apiHandler(async (req: Request) => {
  const user = await getAuthenticatedUserWithScope('subscriptions:read');
  const userId = user.id;

  const { searchParams } = new URL(req.url);
  const { page, limit, search: searchParam } = validateQuery(paginationSchema, searchParams);
  const search = searchParam || '';
  const categoryId = searchParams.get('categoryId');
  const status = searchParams.get('status');
  const archived = searchParams.get('archived');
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

  if (archived === 'true') {
    filter.isArchived = true;
  } else if (archived === 'false' || archived === null) {
    filter.isArchived = false;
  }

  const [subscriptions, total] = await em.findAndCount(SubscriptionEntity, filter, {
    populate: ['category'],
    limit,
    offset: (page - 1) * limit,
    orderBy: { [sortBy]: sortOrder },
  });

  return NextResponse.json({
    success: true,
    data: subscriptions.map(toApiSubscription),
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
  const user = await getAuthenticatedUserWithScope('subscriptions:create');
  const userId = user.id;

  const body = await req.json();
  const validatedData = createSubscriptionSchema.parse(body);
  const normalizedData = normalizeSubscriptionInput(validatedData);

  const em = await getEM();
  let existingSubscription: SubscriptionEntity | null = null;

  if (validatedData.upsert) {
    const subscriptions = await em.find(SubscriptionEntity, {
      user: userId,
      isArchived: false,
    });

    existingSubscription =
      subscriptions.find(
        (subscription) => subscription.name.toLowerCase() === normalizedData.name.toLowerCase()
      ) ?? null;
  }

  const created = existingSubscription === null;

  if (validatedData.dryRun) {
    return NextResponse.json({
      success: true,
      dryRun: true,
      created,
      data: {
        ...normalizedData,
        amount: normalizedData.amountUnknown ? null : normalizedData.amount,
      },
    });
  }

  if (existingSubscription) {
    if (user.permission && !hasScope(user.permission, 'subscriptions:update')) {
      throw new ForbiddenError('missing scope: subscriptions:update');
    }

    existingSubscription.name = normalizedData.name;
    existingSubscription.amount = normalizedData.amount;
    existingSubscription.amountUnknown = normalizedData.amountUnknown;
    existingSubscription.currency = normalizedData.currency;
    existingSubscription.billingCycle = normalizedData.billingCycle;
    existingSubscription.startDate = normalizedData.startDate;
    existingSubscription.nextBillingDate = normalizedData.nextBillingDate;
    existingSubscription.isActive = normalizedData.isActive;
    existingSubscription.description = normalizedData.description;
    existingSubscription.url = normalizedData.url;
    existingSubscription.notes = normalizedData.notes;
    existingSubscription.reminderLeadTime = normalizedData.reminderLeadTime;
    existingSubscription.reminderRepeat = normalizedData.reminderRepeat;
    existingSubscription.updatedAt = new Date();

    if (normalizedData.categoryId) {
      existingSubscription.category = await resolveOwnedCategory(
        em,
        normalizedData.categoryId,
        userId
      );
    } else if (normalizedData.categoryId === null) {
      existingSubscription.category = undefined;
    }

    await em.flush();

    return NextResponse.json({
      success: true,
      created: false,
      data: toApiSubscription(existingSubscription),
    });
  }

  const subscription = em.create(SubscriptionEntity, {
    name: normalizedData.name,
    description: normalizedData.description,
    amount: normalizedData.amount,
    amountUnknown: normalizedData.amountUnknown,
    currency: normalizedData.currency,
    billingCycle: normalizedData.billingCycle,
    startDate: normalizedData.startDate,
    nextBillingDate: normalizedData.nextBillingDate,
    isActive: normalizedData.isActive,
    url: normalizedData.url,
    notes: normalizedData.notes,
    reminderLeadTime: normalizedData.reminderLeadTime,
    reminderRepeat: normalizedData.reminderRepeat,
    user: userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as SubscriptionEntity);

  if (normalizedData.categoryId) {
    subscription.category = await resolveOwnedCategory(em, normalizedData.categoryId, userId);
  } else if (normalizedData.categoryId === null) {
    subscription.category = undefined;
  }

  await em.persist(subscription).flush();

  return NextResponse.json(
    {
      success: true,
      created: true,
      data: toApiSubscription(subscription),
    },
    { status: 201 }
  );
});
