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
import { ValidationError } from '@/lib/errors';
import { FilterQuery } from '@mikro-orm/core';

// User context attached to transport
interface McpContext {
  userId: string;
  role: string;
  permission: string;
}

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
    async (_args, context) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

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

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              upcomingReminders,
              overdueReminders,
              activeSubscriptions,
              monthlySpending,
              expiringDocuments,
              byCategory: spendingByCategory,
            }),
          },
        ],
        structuredContent: {
          upcomingReminders,
          overdueReminders,
          activeSubscriptions,
          monthlySpending,
          expiringDocuments,
          byCategory: spendingByCategory,
        },
      };
    }
  );

  /**
   * list_categories - List available categories
   */
  server.registerTool(
    'list_categories',
    {
      title: 'List Categories',
      description: 'List all categories for organizing subscriptions and other items',
      inputSchema: {},
      outputSchema: {
        categories: z.array(z.any()),
      },
    },
    async (_args, context) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

      const em = await getEM();
      const categories = await em.find(
        CategoryEntity,
        { user: userId },
        { orderBy: { sortOrder: 'ASC' } }
      );

      logger.info({ msg: 'MCP: list_categories', userId, count: categories.length });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ categories }),
          },
        ],
        structuredContent: { categories },
      };
    }
  );

  /**
   * search - Global search across reminders, subscriptions, and documents
   */
  server.registerTool(
    'search',
    {
      title: 'Global Search',
      description: 'Search across all items (reminders, subscriptions, documents)',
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
    async ({ query, limit = 20 }, context) => {
      const userId = (context as unknown as McpContext)?.userId;
      if (!userId) {
        throw new ValidationError('User context not found');
      }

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

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ reminders, subscriptions, documents, total }),
          },
        ],
        structuredContent: { reminders, subscriptions, documents, total },
      };
    }
  );
}
