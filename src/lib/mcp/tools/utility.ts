/**
 * MCP Utility Tools
 * Utility tools for dashboard summary and categories
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getEM } from '@/lib/db';
import { ReminderEntity } from '@/entities/Reminder.entity';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { logger } from '@/lib/logger';
import { createCategorySchema } from '@/lib/validation';
import { getUpcomingItems } from '@/lib/stats/upcoming';
import { FilterQuery } from '@mikro-orm/core';
import {
  createStructuredToolResult,
  createToolAnnotations,
  requireMcpScope,
  withToolErrors,
} from './common';

export function registerUtilityTools(server: McpServer): void {
  /**
   * get_summary - Get dashboard summary statistics
   */
  server.registerTool(
    'get_summary',
    {
      title: 'Get Dashboard Summary',
      description:
        'Get a summary of upcoming reminders, active subscriptions, and expiring documents',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {},
      outputSchema: {
        upcomingReminders: z.number(),
        overdueReminders: z.number(),
        activeSubscriptions: z.number(),
        monthlySpending: z.number(),
        expiringDocuments: z.number(),
        byCategory: z.record(z.string(), z.object({ count: z.number(), amount: z.number() })),
      },
    },
    withToolErrors('get_summary', async (_args, extra) => {
      const { userId } = requireMcpScope(extra, 'stats:read');

      const em = await getEM();
      const now = new Date();

      // Count upcoming reminders (due within 7 days, not completed)
      const weekFromNow = new Date(now);
      weekFromNow.setDate(weekFromNow.getDate() + 7);

      const upcomingFilter: FilterQuery<ReminderEntity> = {
        user: userId,
        isActive: true,
        isCompleted: false,
        dueDate: { $lte: weekFromNow },
      };
      const upcomingReminders = await em.count(ReminderEntity, upcomingFilter);

      // Count overdue reminders
      const overdueFilter: FilterQuery<ReminderEntity> = {
        user: userId,
        isActive: true,
        isCompleted: false,
        dueDate: { $lt: now },
      };
      const overdueReminders = await em.count(ReminderEntity, overdueFilter);

      // Count active subscriptions
      const activeSubscriptions = await em.count(SubscriptionEntity, {
        user: userId,
        isActive: true,
        isArchived: false,
      });

      // Calculate monthly spending
      const subscriptions = await em.find(SubscriptionEntity, {
        user: userId,
        isActive: true,
        isArchived: false,
      });

      let monthlySpending = 0;
      const spendingByCategory: Record<string, { count: number; amount: number }> = {};

      for (const sub of subscriptions) {
        let monthlyAmount = sub.amount;
        // Convert to monthly equivalent based on billing cycle
        switch (sub.billingCycle) {
          case 'daily':
            monthlyAmount = sub.amount * 30;
            break;
          case 'weekly':
            monthlyAmount = sub.amount * 4.33;
            break;
          case 'quarterly':
            monthlyAmount = sub.amount / 3;
            break;
          case 'semiannual':
            monthlyAmount = sub.amount / 6;
            break;
          case 'yearly':
            monthlyAmount = sub.amount / 12;
            break;
          // monthly is as-is
        }
        monthlySpending += monthlyAmount;

        // Track by category
        const categoryName = sub.category?.name || 'Uncategorized';
        if (!spendingByCategory[categoryName]) {
          spendingByCategory[categoryName] = { count: 0, amount: 0 };
        }
        spendingByCategory[categoryName].count++;
        spendingByCategory[categoryName].amount += monthlyAmount;
      }

      // Round to 2 decimal places
      monthlySpending = Math.round(monthlySpending * 100) / 100;

      // Count expiring documents (within 30 days)
      const thirtyDaysFromNow = new Date(now);
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const expiringDocuments = await em.count(DocumentEntity, {
        user: userId,
        isActive: true,
        expiryDate: { $lte: thirtyDaysFromNow },
      });

      logger.info({ msg: 'MCP: get_summary', userId });

      return createStructuredToolResult({
        upcomingReminders,
        overdueReminders,
        activeSubscriptions,
        monthlySpending,
        expiringDocuments,
        byCategory: spendingByCategory,
      });
    })
  );

  /**
   * list_categories - List available categories
   */
  server.registerTool(
    'list_categories',
    {
      title: 'List Categories',
      description:
        'List user and system categories for organizing subscriptions and other items. Use this tool as the source of valid categoryId values: choose the best semantic match by category name, icon, and purpose, and never invent UUIDs.',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {},
      outputSchema: {
        categories: z.array(z.any()),
      },
    },
    withToolErrors('list_categories', async (_args, extra) => {
      const { userId } = requireMcpScope(extra, 'categories:read');

      const em = await getEM();
      const categories = await em.find(
        CategoryEntity,
        { $or: [{ isSystem: true }, { user: userId }] } as FilterQuery<CategoryEntity>,
        { orderBy: { sortOrder: 'ASC', name: 'ASC' } }
      );

      logger.info({ msg: 'MCP: list_categories', userId, count: categories.length });

      return createStructuredToolResult({ categories });
    })
  );

  /**
   * create_category - Create a user-owned category
   */
  server.registerTool(
    'create_category',
    {
      title: 'Create Category',
      description:
        'Create a new user-owned category. Call list_categories first and reuse an existing category whenever one fits; only create a new one if nothing suitable exists, and never a near-duplicate. Returns { category } including its id for use as categoryId.',
      annotations: createToolAnnotations({ readOnly: false, destructive: false }),
      inputSchema: {
        name: createCategorySchema.shape.name.describe('Category name'),
        color: createCategorySchema.shape.color.describe('Hex color such as #3B82F6'),
        icon: createCategorySchema.shape.icon.describe('Optional icon name'),
      },
      outputSchema: {
        category: z.any(),
      },
    },
    withToolErrors('create_category', async (args, extra) => {
      const { userId } = requireMcpScope(extra, 'categories:create');

      const validatedData = createCategorySchema.parse(args);

      const em = await getEM();

      const category = em.create(CategoryEntity, {
        ...validatedData,
        isSystem: false,
        user: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as CategoryEntity);

      await em.persist(category).flush();

      logger.info({ msg: 'MCP: create_category', userId, categoryId: category.id });

      return createStructuredToolResult({ category });
    })
  );

  /**
   * get_upcoming - Upcoming subscription billings and document expiries
   */
  server.registerTool(
    'get_upcoming',
    {
      title: 'Get Upcoming Items',
      description:
        'Get the next subscription billings and document expiries, closest first. Returns { items } where each item has id, type (subscription or document), name, targetDate, daysUntil (negative when overdue), and urgency (danger, warning, or success); subscriptions also include amount, currency, billingCycle, and category.',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .default(5)
          .describe('Number of items to return'),
      },
      outputSchema: {
        items: z.array(z.any()),
      },
    },
    withToolErrors('get_upcoming', async ({ limit = 5 }, extra) => {
      const { userId } = requireMcpScope(extra, 'stats:read');

      const em = await getEM();
      const items = await getUpcomingItems(em, userId, { limit });

      logger.info({ msg: 'MCP: get_upcoming', userId, count: items.length });

      return createStructuredToolResult({ items });
    })
  );

  /**
   * search - Global search across reminders, subscriptions, and documents
   */
  server.registerTool(
    'search',
    {
      title: 'Global Search',
      description: 'Search across all items (reminders, subscriptions, documents)',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        query: z.string().min(1).describe('Search query'),
        limit: z.number().min(1).max(50).optional().default(20).describe('Results per type'),
      },
      outputSchema: {
        reminders: z.array(z.any()),
        subscriptions: z.array(z.any()),
        documents: z.array(z.any()),
        total: z.number(),
      },
    },
    withToolErrors('search', async ({ query, limit = 20 }, extra) => {
      const { userId } = requireMcpScope(
        extra,
        'subscriptions:read',
        'documents:read',
        'reminders:read'
      );

      const em = await getEM();
      const searchPattern = `%${query}%`;

      // Search reminders
      const reminders = await em.find(
        ReminderEntity,
        {
          user: userId,
          isActive: true,
          $or: [{ title: { $like: searchPattern } }, { description: { $like: searchPattern } }],
        } as FilterQuery<ReminderEntity>,
        { limit }
      );

      // Search subscriptions
      const subscriptions = await em.find(
        SubscriptionEntity,
        {
          user: userId,
          isArchived: false,
          $or: [{ name: { $like: searchPattern } }, { description: { $like: searchPattern } }],
        } as FilterQuery<SubscriptionEntity>,
        { limit, populate: ['category'] }
      );

      // Search documents
      const documents = await em.find(
        DocumentEntity,
        {
          user: userId,
          isActive: true,
          $or: [
            { name: { $like: searchPattern } },
            { documentNumber: { $like: searchPattern } },
            { issuingAuthority: { $like: searchPattern } },
            { notes: { $like: searchPattern } },
          ],
        } as FilterQuery<DocumentEntity>,
        { limit }
      );

      const total = reminders.length + subscriptions.length + documents.length;

      logger.info({ msg: 'MCP: search', userId, query, total });

      return createStructuredToolResult({ reminders, subscriptions, documents, total });
    })
  );
}
