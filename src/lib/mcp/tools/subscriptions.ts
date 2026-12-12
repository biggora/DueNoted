/**
 * MCP Subscription Tools
 * Tools for managing subscriptions via Model Context Protocol
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { EntityManager, FilterQuery, QueryOrder } from '@mikro-orm/core';
import { CategoryEntity } from '@/entities/Category.entity';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { SubscriptionService } from '@/database/services/SubscriptionService';
import { getEM } from '@/lib/db';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { calculateNextBillingDate } from '@/lib/billing';
import { SubscriptionReminderRepeats } from '@/config';
import { createSubscriptionSchema, updateSubscriptionSchema } from '@/lib/validation';
import {
  createStructuredToolResult,
  createToolAnnotations,
  requireMcpScope,
  withToolErrors,
} from './common';

const BillingCycleSchema = z.enum([
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'semiannual',
  'yearly',
]);

const SubscriptionReminderRepeatSchema = z.enum(['none', 'once_daily', 'twice_daily']);
const DEFAULT_SUBSCRIPTION_REMINDER_LEAD_TIME = 3;
const DEFAULT_SUBSCRIPTION_REMINDER_REPEAT = SubscriptionReminderRepeats.ONCE_DAILY;

const SubscriptionToolOutputSchema = {
  subscription: z.any(),
};

function normalizeOptionalString(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeSubscriptionName(value: string): string {
  return value.trim().toLocaleLowerCase();
}

async function findOwnedSubscription(
  id: string,
  userId: string,
  populateCategory: boolean = false
): Promise<SubscriptionEntity> {
  const em = await getEM();
  const subscription = await em.findOne(
    SubscriptionEntity,
    { id },
    populateCategory ? { populate: ['category'] } : undefined
  );

  if (!subscription || subscription.user.id !== userId) {
    throw new NotFoundError('Subscription not found');
  }

  return subscription;
}

async function reloadSubscription(id: string): Promise<SubscriptionEntity> {
  const em = await getEM();
  const subscription = await em.findOne(SubscriptionEntity, { id }, { populate: ['category'] });

  if (!subscription) {
    throw new NotFoundError('Subscription not found');
  }

  return subscription;
}

async function findOwnedNonArchivedSubscriptionByName(
  userId: string,
  name: string
): Promise<SubscriptionEntity | null> {
  const em = await getEM();
  const subscriptions = await em.find(SubscriptionEntity, {
    user: userId,
    isArchived: false,
  });
  const normalizedName = normalizeSubscriptionName(name);

  return (
    subscriptions.find(
      (subscription) => normalizeSubscriptionName(subscription.name) === normalizedName
    ) ?? null
  );
}

async function resolveOwnedCategory(
  em: EntityManager,
  categoryId: string,
  userId: string
): Promise<CategoryEntity> {
  const category = await em.findOne(CategoryEntity, { id: categoryId });

  if (!category || (!category.isSystem && category.user?.id !== userId)) {
    throw new NotFoundError('Category not found');
  }

  return category;
}

async function createSubscriptionForUser(
  userId: string,
  input: {
    name: string;
    amount: number;
    currency: string;
    billingCycle: z.infer<typeof BillingCycleSchema>;
    startDate: string;
    categoryId?: string;
    description?: string;
    url?: string;
    notes?: string;
    reminderLeadTime?: number | null;
    reminderRepeat?: z.infer<typeof SubscriptionReminderRepeatSchema> | null;
    isActive?: boolean;
  }
): Promise<SubscriptionEntity> {
  const em = await getEM();
  const startDate = new Date(input.startDate);

  if (Number.isNaN(startDate.getTime())) {
    throw new ValidationError('startDate must be a valid ISO 8601 date-time string');
  }

  const category = input.categoryId
    ? await resolveOwnedCategory(em, input.categoryId, userId)
    : undefined;

  const subscription = em.create(SubscriptionEntity, {
    user: userId,
    name: input.name,
    amount: input.amount,
    currency: input.currency,
    billingCycle: input.billingCycle,
    startDate,
    nextBillingDate: calculateNextBillingDate(startDate, input.billingCycle),
    description: normalizeOptionalString(input.description),
    url: normalizeOptionalString(input.url),
    notes: normalizeOptionalString(input.notes),
    reminderLeadTime: input.reminderLeadTime ?? DEFAULT_SUBSCRIPTION_REMINDER_LEAD_TIME,
    reminderRepeat: input.reminderRepeat ?? DEFAULT_SUBSCRIPTION_REMINDER_REPEAT,
    isActive: input.isActive ?? true,
    isArchived: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as SubscriptionEntity);

  if (category) {
    subscription.category = category;
  }

  await em.persist(subscription).flush();
  return reloadSubscription(subscription.id);
}

async function updateSubscriptionForUser(
  userId: string,
  input: {
    id: string;
    name?: string;
    amount?: number;
    currency?: string;
    billingCycle?: z.infer<typeof BillingCycleSchema>;
    startDate?: string;
    isActive?: boolean;
    categoryId?: string | null;
    description?: string;
    url?: string;
    notes?: string;
    reminderLeadTime?: number | null;
    reminderRepeat?: z.infer<typeof SubscriptionReminderRepeatSchema> | null;
  }
): Promise<SubscriptionEntity> {
  const em = await getEM();
  const subscription = await findOwnedSubscription(input.id, userId);
  const category = input.categoryId
    ? await resolveOwnedCategory(em, input.categoryId, userId)
    : undefined;

  if (input.name !== undefined) subscription.name = input.name;
  if (input.amount !== undefined) subscription.amount = input.amount;
  if (input.currency !== undefined) subscription.currency = input.currency;
  if (input.billingCycle !== undefined) subscription.billingCycle = input.billingCycle;
  if (input.isActive !== undefined) subscription.isActive = input.isActive;
  if (input.description !== undefined) {
    subscription.description = normalizeOptionalString(input.description);
  }
  if (input.url !== undefined) {
    subscription.url = normalizeOptionalString(input.url);
  }
  if (input.notes !== undefined) {
    subscription.notes = normalizeOptionalString(input.notes);
  }
  if (input.reminderLeadTime !== undefined) {
    subscription.reminderLeadTime = input.reminderLeadTime ?? undefined;
  }
  if (input.reminderRepeat !== undefined) {
    subscription.reminderRepeat = input.reminderRepeat ?? undefined;
  }
  if (input.categoryId !== undefined) {
    subscription.category = category;
  }

  if (input.startDate !== undefined) {
    const startDate = new Date(input.startDate);
    if (Number.isNaN(startDate.getTime())) {
      throw new ValidationError('startDate must be a valid ISO 8601 date-time string');
    }
    subscription.startDate = startDate;
  }

  if (input.startDate !== undefined || input.billingCycle !== undefined) {
    subscription.nextBillingDate = calculateNextBillingDate(
      subscription.startDate,
      subscription.billingCycle
    );
  }

  subscription.updatedAt = new Date();
  await em.flush();

  return reloadSubscription(subscription.id);
}

export function registerSubscriptionTools(server: McpServer): void {
  server.registerTool(
    'list_subscriptions',
    {
      title: 'List Subscriptions',
      description: 'List subscriptions for the authenticated user with optional filters.',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        search: z.string().optional().describe('Search by subscription name.'),
        categoryId: z.string().uuid().optional().describe('Filter by category ID.'),
        status: z
          .enum(['active', 'inactive', 'all'])
          .optional()
          .default('active')
          .describe('Filter by active status.'),
        archived: z.boolean().optional().default(false).describe('Include archived subscriptions.'),
        sortBy: z
          .enum(['name', 'amount', 'currency', 'billingCycle', 'startDate', 'nextBillingDate'])
          .optional()
          .default('nextBillingDate')
          .describe('Field to sort by.'),
        sortOrder: z.enum(['asc', 'desc']).optional().default('asc').describe('Sort direction.'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .default(50)
          .describe('Maximum number of results to return.'),
        offset: z
          .number()
          .int()
          .min(0)
          .optional()
          .default(0)
          .describe('Number of results to skip for pagination.'),
      },
      outputSchema: {
        subscriptions: z.array(z.any()),
        total: z.number(),
        count: z.number(),
        offset: z.number(),
        hasMore: z.boolean(),
        nextOffset: z.number().optional(),
      },
    },
    withToolErrors(
      'list_subscriptions',
      async (
        {
          search,
          categoryId,
          status = 'active',
          archived = false,
          sortBy = 'nextBillingDate',
          sortOrder = 'asc',
          limit = 50,
          offset = 0,
        },
        extra
      ) => {
        const { userId } = requireMcpScope(extra, 'subscriptions:read');
        const em = await getEM();
        const filter: FilterQuery<SubscriptionEntity> = { user: userId };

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
        if (!archived) {
          filter.isArchived = false;
        }

        const subscriptions = await em.find(SubscriptionEntity, filter, {
          populate: ['category'],
          orderBy: { [sortBy]: sortOrder === 'asc' ? QueryOrder.ASC : QueryOrder.DESC },
          limit,
          offset,
        });

        const total = await em.count(SubscriptionEntity, filter);
        const count = subscriptions.length;
        const hasMore = total > offset + count;

        logger.info({ msg: 'MCP: list_subscriptions', userId, count });

        return createStructuredToolResult({
          subscriptions,
          total,
          count,
          offset,
          hasMore,
          ...(hasMore ? { nextOffset: offset + count } : {}),
        });
      }
    )
  );

  server.registerTool(
    'get_subscription',
    {
      title: 'Get Subscription',
      description: 'Get details of a specific subscription by ID.',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID.'),
      },
      outputSchema: SubscriptionToolOutputSchema,
    },
    withToolErrors('get_subscription', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'subscriptions:read');
      const subscription = await findOwnedSubscription(id, userId, true);

      logger.info({ msg: 'MCP: get_subscription', userId, subscriptionId: id });

      return createStructuredToolResult({ subscription });
    })
  );

  server.registerTool(
    'create_subscription',
    {
      title: 'Create Subscription',
      description:
        'Create a new subscription for the authenticated user. Before setting categoryId, call list_categories and pick the best semantic match by name, icon, and existing category purpose. Never invent category UUIDs. Always set reminderLeadTime and reminderRepeat; defaults are provided if the user does not specify them.',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: false,
      }),
      inputSchema: {
        name: z.string().min(1).describe('Subscription name.'),
        amount: z.number().positive().describe('Billing amount per cycle.'),
        currency: z.string().min(1).default('USD').describe('Currency code such as USD or EUR.'),
        billingCycle: BillingCycleSchema.describe('Billing frequency.'),
        startDate: z.string().datetime().describe('Start date as an ISO 8601 string.'),
        categoryId: z
          .string()
          .uuid()
          .optional()
          .describe(
            'Category ID selected from list_categories. Choose the closest semantic match: entertainment/streaming/media for Netflix/Spotify/YouTube, software/SaaS/productivity for apps and cloud tools, utilities/telecom for phone/internet, finance for banking/insurance. Omit only when no listed category fits.'
          ),
        description: z.string().optional().describe('Optional description.'),
        url: z.string().url().optional().describe('Optional management URL.'),
        notes: z.string().optional().describe('Optional notes.'),
        reminderLeadTime: z
          .number()
          .int()
          .min(1)
          .max(10)
          .nullable()
          .optional()
          .default(DEFAULT_SUBSCRIPTION_REMINDER_LEAD_TIME)
          .describe(
            'Reminder lead time in days, 1-10. In create mode this defaults to 3 when omitted; use null only in update mode to clear the field.'
          ),
        reminderRepeat: SubscriptionReminderRepeatSchema.nullable()
          .optional()
          .default(DEFAULT_SUBSCRIPTION_REMINDER_REPEAT)
          .describe(
            'Reminder repeat frequency. In create mode this defaults to once_daily when omitted; use none only when the user asks for no repeated reminders, and null only in update mode to clear the field.'
          ),
        isActive: z
          .boolean()
          .optional()
          .default(true)
          .describe('Whether the subscription is active.'),
      },
      outputSchema: SubscriptionToolOutputSchema,
    },
    withToolErrors('create_subscription', async (args, extra) => {
      const { userId } = requireMcpScope(extra, 'subscriptions:create');
      const subscription = await createSubscriptionForUser(userId, args);

      logger.info({ msg: 'MCP: create_subscription', userId, subscriptionId: subscription.id });

      return createStructuredToolResult({ subscription });
    })
  );

  server.registerTool(
    'update_subscription',
    {
      title: 'Update Subscription',
      description: 'Update an existing subscription.',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: true,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID.'),
        name: z.string().min(1).optional().describe('Updated subscription name.'),
        amount: z.number().positive().optional().describe('Updated billing amount.'),
        currency: z.string().min(1).optional().describe('Updated currency code.'),
        billingCycle: BillingCycleSchema.optional().describe('Updated billing frequency.'),
        startDate: z.string().datetime().optional().describe('Updated start date as ISO 8601.'),
        isActive: z.boolean().optional().describe('Updated active status.'),
        categoryId: z
          .string()
          .uuid()
          .nullable()
          .optional()
          .describe(
            'Updated category ID selected from list_categories, or null to clear the category. Do not invent category IDs.'
          ),
        description: z.string().optional().describe('Updated description.'),
        url: z.string().url().optional().describe('Updated management URL.'),
        notes: z.string().optional().describe('Updated notes.'),
        reminderLeadTime: z
          .number()
          .int()
          .min(1)
          .max(10)
          .nullable()
          .optional()
          .describe(
            'Updated reminder lead time in days, 1-10; null clears the reminder lead time.'
          ),
        reminderRepeat: SubscriptionReminderRepeatSchema.nullable()
          .optional()
          .describe('Updated reminder repeat frequency; null clears the repeat setting.'),
      },
      outputSchema: SubscriptionToolOutputSchema,
    },
    withToolErrors('update_subscription', async (args, extra) => {
      const { userId } = requireMcpScope(extra, 'subscriptions:update');
      const subscription = await updateSubscriptionForUser(userId, args);

      logger.info({ msg: 'MCP: update_subscription', userId, subscriptionId: args.id });

      return createStructuredToolResult({ subscription });
    })
  );

  server.registerTool(
    'archive_subscription',
    {
      title: 'Archive Subscription',
      description: 'Archive a subscription without deleting it.',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: true,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID.'),
      },
      outputSchema: SubscriptionToolOutputSchema,
    },
    withToolErrors('archive_subscription', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'subscriptions:update');
      const subscriptionService = new SubscriptionService();
      const archivedSubscription = await subscriptionService.archiveSubscription(id, userId);
      const subscription = await reloadSubscription(archivedSubscription.id);

      logger.info({ msg: 'MCP: archive_subscription', userId, subscriptionId: id });

      return createStructuredToolResult({ subscription });
    })
  );

  server.registerTool(
    'delete_subscription',
    {
      title: 'Delete Subscription',
      description: 'Delete a subscription permanently.',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: true,
        idempotent: true,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID.'),
      },
      outputSchema: {
        success: z.boolean(),
        message: z.string(),
      },
    },
    withToolErrors('delete_subscription', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'subscriptions:delete');
      const em = await getEM();
      const subscription = await findOwnedSubscription(id, userId);

      await em.remove(subscription).flush();

      logger.info({ msg: 'MCP: delete_subscription', userId, subscriptionId: id });

      return createStructuredToolResult({
        success: true,
        message: 'Subscription deleted successfully',
      });
    })
  );

  server.registerTool(
    'mark_subscription_paid',
    {
      title: 'Mark Subscription Paid',
      description: 'Advance a subscription to its next billing cycle and reset its reminder state.',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: false,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID.'),
      },
      outputSchema: SubscriptionToolOutputSchema,
    },
    withToolErrors('mark_subscription_paid', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'subscriptions:update');
      const subscriptionService = new SubscriptionService();
      const updatedSubscription = await subscriptionService.markAsPaid(id, userId);
      const subscription = await reloadSubscription(updatedSubscription.id);

      logger.info({ msg: 'MCP: mark_subscription_paid', userId, subscriptionId: id });

      return createStructuredToolResult({ subscription });
    })
  );

  server.registerTool(
    'create_or_update_subscription',
    {
      title: 'Create Or Update Subscription',
      description:
        'Update by ID when provided; otherwise create or update the authenticated user subscription matched by exact case-insensitive name. Before setting categoryId, call list_categories and pick the best semantic match by name, icon, and existing category purpose. Never invent category UUIDs.',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: false,
      }),
      inputSchema: {
        id: z.string().uuid().optional().describe('Existing subscription ID for update mode.'),
        name: z
          .string()
          .min(1)
          .optional()
          .describe(
            'Subscription name. Required when no ID is provided and used for case-insensitive upsert matching.'
          ),
        amount: z.number().positive().optional().describe('Billing amount per cycle.'),
        currency: z.string().min(1).optional().describe('Currency code such as USD or EUR.'),
        billingCycle: BillingCycleSchema.optional().describe('Billing frequency.'),
        startDate: z.string().datetime().optional().describe('Start date as an ISO 8601 string.'),
        categoryId: z
          .string()
          .uuid()
          .nullable()
          .optional()
          .describe(
            'Category ID selected from list_categories, or null to clear the category on update. In create mode, choose the closest semantic match from list_categories by name, icon, and purpose; never invent UUIDs.'
          ),
        description: z.string().optional().describe('Optional description.'),
        url: z.string().url().optional().describe('Optional management URL.'),
        notes: z.string().optional().describe('Optional notes.'),
        reminderLeadTime: z
          .number()
          .int()
          .min(1)
          .max(10)
          .nullable()
          .optional()
          .describe(
            'Reminder lead time in days, 1-10. In create mode this defaults to 3 when omitted; use null only in update mode to clear the field.'
          ),
        reminderRepeat: SubscriptionReminderRepeatSchema.nullable()
          .optional()
          .describe(
            'Reminder repeat frequency. In create mode this defaults to once_daily when omitted; use none only when the user asks for no repeated reminders, and null only in update mode to clear the field.'
          ),
        isActive: z.boolean().optional().describe('Whether the subscription is active.'),
      },
      outputSchema: {
        mode: z.enum(['create', 'update']),
        subscription: z.any(),
      },
    },
    withToolErrors('create_or_update_subscription', async (args, extra) => {
      const { userId } = requireMcpScope(extra, 'subscriptions:create', 'subscriptions:update');

      if (args.id) {
        const subscription = await updateSubscriptionForUser(userId, {
          ...args,
          id: args.id,
        });

        logger.info({
          msg: 'MCP: create_or_update_subscription',
          mode: 'update',
          userId,
          subscriptionId: args.id,
        });

        return createStructuredToolResult({ mode: 'update' as const, subscription });
      }

      if (!args.name) {
        throw new ValidationError('Create or upsert mode requires name');
      }

      const existingSubscription = await findOwnedNonArchivedSubscriptionByName(userId, args.name);
      if (existingSubscription) {
        const subscription = await updateSubscriptionForUser(userId, {
          ...args,
          id: existingSubscription.id,
        });

        logger.info({
          msg: 'MCP: create_or_update_subscription',
          mode: 'update',
          userId,
          subscriptionId: existingSubscription.id,
        });

        return createStructuredToolResult({ mode: 'update' as const, subscription });
      }

      if (args.amount === undefined || !args.currency || !args.billingCycle || !args.startDate) {
        throw new ValidationError(
          'Create mode requires name, amount, currency, billingCycle, and startDate'
        );
      }

      const subscription = await createSubscriptionForUser(userId, {
        name: args.name,
        amount: args.amount,
        currency: args.currency,
        billingCycle: args.billingCycle,
        startDate: args.startDate,
        categoryId: args.categoryId ?? undefined,
        description: args.description,
        url: args.url,
        notes: args.notes,
        reminderLeadTime: args.reminderLeadTime,
        reminderRepeat: args.reminderRepeat,
        isActive: args.isActive,
      });

      logger.info({
        msg: 'MCP: create_or_update_subscription',
        mode: 'create',
        userId,
        subscriptionId: subscription.id,
      });

      return createStructuredToolResult({ mode: 'create' as const, subscription });
    })
  );

  server.registerTool(
    'validate_subscription_payload',
    {
      title: 'Validate Subscription Payload',
      description:
        'Validate a subscription payload against the shared create or update schema without writing data.',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        mode: z
          .enum(['create', 'update'])
          .default('create')
          .describe('Choose the schema to validate against.'),
        payload: z
          .record(z.string(), z.unknown())
          .describe('Raw subscription payload to validate.'),
      },
      outputSchema: {
        valid: z.boolean(),
        mode: z.enum(['create', 'update']),
        parsedPayload: z.any(),
      },
    },
    withToolErrors('validate_subscription_payload', async ({ mode = 'create', payload }, extra) => {
      requireMcpScope(extra, 'subscriptions:read');

      const schema = mode === 'create' ? createSubscriptionSchema : updateSubscriptionSchema;
      const result = schema.safeParse(payload);

      if (!result.success) {
        const errors = result.error.issues.map((issue) => {
          const path = issue.path.length > 0 ? issue.path.join('.') : 'payload';
          return `${path}: ${issue.message}`;
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ valid: false, mode, errors }, null, 2),
            },
          ],
          isError: true as const,
        };
      }

      return createStructuredToolResult({
        valid: true,
        mode,
        parsedPayload: result.data,
      });
    })
  );
}
