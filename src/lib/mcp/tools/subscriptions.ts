/**
 * MCP Subscription Tools
 * Tools for managing subscriptions via Model Context Protocol
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { ReminderEntity, ReminderPriority, NotifyVia } from '@/entities/Reminder.entity';
import { calculateNextBillingDate } from '@/lib/billing';
import { logger } from '@/lib/logger';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import { subDays } from 'date-fns';

// User context attached to transport
interface McpContext {
  userId: string;
  role: string;
  permission: string;
}

export function registerSubscriptionTools(server: McpServer): void {
  /**
   * list_subscriptions - List user's subscriptions
   */
  server.registerTool(
    'list_subscriptions',
    {
      title: 'List Subscriptions',
      description: 'List all subscriptions for the authenticated user with optional filters',
      inputSchema: {
        search: z.string().optional().describe('Search by name'),
        status: z
          .enum(['active', 'inactive', 'all'])
          .optional()
          .default('active')
          .describe('Filter by status'),
        archived: z.boolean().optional().default(false).describe('Include archived subscriptions'),
        sortBy: z.string().optional().default('nextBillingDate').describe('Sort field'),
        sortOrder: z.enum(['asc', 'desc']).optional().default('asc').describe('Sort order'),
        limit: z
          .number()
          .min(1)
          .max(100)
          .optional()
          .default(50)
          .describe('Maximum number of results'),
      },
      outputSchema: {
        subscriptions: z.array(z.any()),
        total: z.number(),
      },
    },
    async (
      {
        search,
        status = 'active',
        archived = false,
        sortBy = 'nextBillingDate',
        sortOrder = 'asc',
        limit = 50,
      },
      context
    ) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

      const em = await getEM();
      const filter: FilterQuery<SubscriptionEntity> = { user: userId };

      if (search) {
        filter.name = { $like: `%${search}%` };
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
      });

      const total = await em.count(SubscriptionEntity, filter);

      logger.info({ msg: 'MCP: list_subscriptions', userId, count: subscriptions.length });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ subscriptions, total }),
          },
        ],
        structuredContent: { subscriptions, total },
      };
    }
  );

  /**
   * get_subscription - Get a specific subscription
   */
  server.registerTool(
    'get_subscription',
    {
      title: 'Get Subscription',
      description: 'Get details of a specific subscription by ID',
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID'),
      },
      outputSchema: {
        subscription: z.any(),
      },
    },
    async ({ id }, context) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

      const em = await getEM();
      const subscription = await em.findOne(SubscriptionEntity, { id }, { populate: ['category'] });

      if (!subscription || subscription.user.id !== userId) {
        throw new NotFoundError('Subscription not found');
      }

      logger.info({ msg: 'MCP: get_subscription', userId, subscriptionId: id });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ subscription }),
          },
        ],
        structuredContent: { subscription },
      };
    }
  );

  /**
   * create_subscription - Create a new subscription
   */
  server.registerTool(
    'create_subscription',
    {
      title: 'Create Subscription',
      description: 'Create a new subscription with automatic billing date calculation',
      inputSchema: {
        name: z.string().min(1).describe('Subscription name'),
        amount: z.number().positive().describe('Billing amount per cycle'),
        currency: z.string().default('USD').describe('Currency code (e.g., USD, EUR)'),
        billingCycle: z
          .enum(['daily', 'weekly', 'monthly', 'quarterly', 'semiannual', 'yearly'])
          .describe('Billing frequency'),
        startDate: z.string().datetime().describe('Start date (ISO 8601)'),
        categoryId: z.string().uuid().optional().describe('Optional category ID'),
        description: z.string().optional().describe('Optional description'),
        url: z.string().url().optional().describe('Optional management URL'),
        reminderLeadTime: z
          .number()
          .min(1)
          .max(10)
          .optional()
          .describe('Days before billing to remind (1-10)'),
        reminderRepeat: z
          .enum(['none', 'once_daily', 'twice_daily'])
          .optional()
          .describe('Reminder repeat frequency'),
      },
      outputSchema: {
        subscription: z.any(),
      },
    },
    async (
      {
        name,
        amount,
        currency,
        billingCycle,
        startDate,
        categoryId,
        description,
        url,
        reminderLeadTime,
        reminderRepeat,
      },
      context
    ) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

      const em = await getEM();
      const startDateObj = new Date(startDate);
      const nextBillingDate = calculateNextBillingDate(startDateObj, billingCycle);

      const subscription = em.create(SubscriptionEntity, {
        user: userId,
        name,
        amount,
        currency,
        billingCycle,
        startDate: startDateObj,
        nextBillingDate,
        categoryId: categoryId || null,
        description,
        url,
        reminderLeadTime,
        reminderRepeat,
        isActive: true,
        isArchived: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as SubscriptionEntity);

      await em.persist(subscription).flush();

      // Create reminder if reminderLeadTime is set
      if (reminderLeadTime) {
        const daysBefore = reminderLeadTime;
        const dueDate = subDays(nextBillingDate, daysBefore);

        if (dueDate > new Date()) {
          const reminder = em.create(ReminderEntity, {
            user: userId,
            title: `${subscription.name} - billing reminder`,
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
            reminderRepeat: reminderRepeat === 'none' ? undefined : reminderRepeat,
            createdAt: new Date(),
            updatedAt: new Date(),
          } as unknown as ReminderEntity);

          em.persist(reminder);
          await em.flush();
        }
      }

      logger.info({ msg: 'MCP: create_subscription', userId, subscriptionId: subscription.id });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ subscription }),
          },
        ],
        structuredContent: { subscription },
      };
    }
  );

  /**
   * update_subscription - Update an existing subscription
   */
  server.registerTool(
    'update_subscription',
    {
      title: 'Update Subscription',
      description: 'Update an existing subscription',
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID'),
        name: z.string().min(1).optional().describe('New name'),
        amount: z.number().positive().optional().describe('New amount'),
        billingCycle: z
          .enum(['daily', 'weekly', 'monthly', 'quarterly', 'semiannual', 'yearly'])
          .optional()
          .describe('New billing cycle'),
        startDate: z.string().datetime().optional().describe('New start date (ISO 8601)'),
        isActive: z.boolean().optional().describe('Active status'),
        categoryId: z.string().uuid().optional().describe('New category ID'),
        description: z.string().optional().describe('New description'),
        url: z.string().url().optional().describe('New management URL'),
      },
      outputSchema: {
        subscription: z.any(),
      },
    },
    async (
      { id, name, amount, billingCycle, startDate, isActive, categoryId, description, url },
      context
    ) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

      const em = await getEM();
      const subscription = await em.findOne(SubscriptionEntity, { id });

      if (!subscription || subscription.user.id !== userId) {
        throw new NotFoundError('Subscription not found');
      }

      // Update fields that are provided
      if (name !== undefined) subscription.name = name;
      if (amount !== undefined) subscription.amount = amount;
      if (billingCycle !== undefined) subscription.billingCycle = billingCycle;
      if (startDate !== undefined) {
        subscription.startDate = new Date(startDate);
        // Recalculate next billing date if billing cycle changed
        const newStartDate = new Date(startDate);
        const newBillingCycle = billingCycle || subscription.billingCycle;
        subscription.nextBillingDate = calculateNextBillingDate(newStartDate, newBillingCycle);
      }
      if (isActive !== undefined) subscription.isActive = isActive;
      if (categoryId !== undefined) subscription.category = categoryId as unknown as CategoryEntity;
      if (description !== undefined) subscription.description = description;
      if (url !== undefined) subscription.url = url;

      subscription.updatedAt = new Date();
      await em.flush();

      logger.info({ msg: 'MCP: update_subscription', userId, subscriptionId: id });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ subscription }),
          },
        ],
        structuredContent: { subscription },
      };
    }
  );

  /**
   * archive_subscription - Archive a subscription
   */
  server.registerTool(
    'archive_subscription',
    {
      title: 'Archive Subscription',
      description: 'Archive a subscription (soft delete, keeps data but hides from active lists)',
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID'),
      },
      outputSchema: {
        subscription: z.any(),
      },
    },
    async ({ id }, context) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

      const em = await getEM();
      const subscription = await em.findOne(SubscriptionEntity, { id });

      if (!subscription || subscription.user.id !== userId) {
        throw new NotFoundError('Subscription not found');
      }

      subscription.isArchived = true;
      subscription.archivedAt = new Date();
      subscription.updatedAt = new Date();
      await em.flush();

      logger.info({ msg: 'MCP: archive_subscription', userId, subscriptionId: id });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ subscription }),
          },
        ],
        structuredContent: { subscription },
      };
    }
  );

  /**
   * delete_subscription - Delete a subscription permanently
   */
  server.registerTool(
    'delete_subscription',
    {
      title: 'Delete Subscription',
      description: 'Delete a subscription permanently',
      inputSchema: {
        id: z.string().uuid().describe('Subscription ID'),
      },
      outputSchema: {
        success: z.boolean(),
        message: z.string(),
      },
    },
    async ({ id }, context) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

      const em = await getEM();
      const subscription = await em.findOne(SubscriptionEntity, { id });

      if (!subscription || subscription.user.id !== userId) {
        throw new NotFoundError('Subscription not found');
      }

      await em.remove(subscription).flush();

      logger.info({ msg: 'MCP: delete_subscription', userId, subscriptionId: id });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ success: true, message: 'Subscription deleted successfully' }),
          },
        ],
        structuredContent: { success: true, message: 'Subscription deleted successfully' },
      };
    }
  );
}
