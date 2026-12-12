/**
 * MCP Reminder Tools
 * Tools for managing reminders via Model Context Protocol
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getEM } from '@/lib/db';
import { ReminderEntity, ReminderPriority, NotifyVia } from '@/entities/Reminder.entity';
import { logger } from '@/lib/logger';
import { NotFoundError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import {
  createStructuredToolResult,
  createToolAnnotations,
  requireMcpScope,
  withToolErrors,
} from './common';

export function registerReminderTools(server: McpServer): void {
  /**
   * list_reminders - List user's reminders with filters
   */
  server.registerTool(
    'list_reminders',
    {
      title: 'List Reminders',
      description: 'List all reminders for the authenticated user with optional filters',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        search: z.string().optional().describe('Search by title'),
        priority: z.enum(['low', 'medium', 'high']).optional().describe('Filter by priority'),
        completed: z.boolean().optional().describe('Filter by completion status'),
        sortBy: z
          .string()
          .optional()
          .default('dueDate')
          .describe('Sort field (dueDate, title, priority, createdAt)'),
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
        reminders: z.array(z.any()),
        total: z.number(),
      },
    },
    withToolErrors(
      'list_reminders',
      async (
        { search, priority, completed, sortBy = 'dueDate', sortOrder = 'asc', limit = 50 },
        extra
      ) => {
        const { userId } = requireMcpScope(extra, 'reminders:read');

        const em = await getEM();
        const filter: FilterQuery<ReminderEntity> = { user: userId, isActive: true };

        if (search) {
          filter.title = { $like: `%${search}%` };
        }
        if (priority) {
          filter.priority = priority as ReminderPriority;
        }
        if (completed !== undefined) {
          filter.isCompleted = completed;
        }

        const reminders = await em.find(ReminderEntity, filter, {
          orderBy: { [sortBy]: sortOrder === 'asc' ? QueryOrder.ASC : QueryOrder.DESC },
          limit,
        });

        const total = await em.count(ReminderEntity, filter);

        logger.info({ msg: 'MCP: list_reminders', userId, count: reminders.length });

        return createStructuredToolResult({ reminders, total });
      }
    )
  );

  /**
   * get_reminder - Get a specific reminder
   */
  server.registerTool(
    'get_reminder',
    {
      title: 'Get Reminder',
      description: 'Get details of a specific reminder by ID',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        id: z.string().uuid().describe('Reminder ID'),
      },
      outputSchema: {
        reminder: z.any(),
      },
    },
    withToolErrors('get_reminder', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'reminders:read');

      const em = await getEM();
      const reminder = await em.findOne(ReminderEntity, { id, user: userId });

      if (!reminder) {
        throw new NotFoundError('Reminder not found');
      }

      logger.info({ msg: 'MCP: get_reminder', userId, reminderId: id });

      return createStructuredToolResult({ reminder });
    })
  );

  /**
   * create_reminder - Create a new reminder
   */
  server.registerTool(
    'create_reminder',
    {
      title: 'Create Reminder',
      description: 'Create a new reminder',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: false,
      }),
      inputSchema: {
        title: z.string().min(1).describe('Reminder title'),
        description: z.string().optional().describe('Reminder description'),
        dueDate: z.string().datetime().describe('Due date and time (ISO 8601)'),
        priority: z
          .enum(['low', 'medium', 'high'])
          .optional()
          .default('medium')
          .describe('Reminder priority'),
        reminderRepeat: z
          .enum(['none', 'once_daily', 'twice_daily', 'daily', 'weekly', 'monthly'])
          .optional()
          .describe('Repeat frequency'),
      },
      outputSchema: {
        reminder: z.any(),
      },
    },
    withToolErrors(
      'create_reminder',
      async ({ title, description, dueDate, priority = 'medium', reminderRepeat }, extra) => {
        const { userId } = requireMcpScope(extra, 'reminders:create');

        const em = await getEM();

        const reminder = em.create(ReminderEntity, {
          user: userId,
          title,
          description,
          dueDate: new Date(dueDate),
          priority: priority as ReminderPriority,
          reminderRepeat: reminderRepeat || undefined,
          entityType: 'manual',
          notifyVia: NotifyVia.APP,
          isActive: true,
          isCompleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as unknown as ReminderEntity);

        await em.persist(reminder).flush();

        logger.info({ msg: 'MCP: create_reminder', userId, reminderId: reminder.id });

        return createStructuredToolResult({ reminder });
      }
    )
  );

  /**
   * update_reminder - Update an existing reminder
   */
  server.registerTool(
    'update_reminder',
    {
      title: 'Update Reminder',
      description: 'Update an existing reminder',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: true,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Reminder ID'),
        title: z.string().min(1).optional().describe('New title'),
        description: z.string().optional().describe('New description'),
        dueDate: z.string().datetime().optional().describe('New due date (ISO 8601)'),
        priority: z.enum(['low', 'medium', 'high']).optional().describe('New priority'),
        isCompleted: z.boolean().optional().describe('Mark as completed/uncompleted'),
      },
      outputSchema: {
        reminder: z.any(),
      },
    },
    withToolErrors(
      'update_reminder',
      async ({ id, title, description, dueDate, priority, isCompleted }, extra) => {
        const { userId } = requireMcpScope(extra, 'reminders:update');

        const em = await getEM();
        const reminder = await em.findOne(ReminderEntity, { id, user: userId });

        if (!reminder) {
          throw new NotFoundError('Reminder not found');
        }

        // Update fields that are provided
        if (title !== undefined) reminder.title = title;
        if (description !== undefined) reminder.description = description;
        if (dueDate !== undefined) reminder.dueDate = new Date(dueDate);
        if (priority !== undefined) reminder.priority = priority as ReminderPriority;
        if (isCompleted !== undefined) reminder.isCompleted = isCompleted;

        reminder.updatedAt = new Date();
        await em.flush();

        logger.info({ msg: 'MCP: update_reminder', userId, reminderId: id });

        return createStructuredToolResult({ reminder });
      }
    )
  );

  /**
   * complete_reminder - Mark a reminder as completed
   */
  server.registerTool(
    'complete_reminder',
    {
      title: 'Complete Reminder',
      description: 'Mark a reminder as completed',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: true,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Reminder ID'),
      },
      outputSchema: {
        reminder: z.any(),
      },
    },
    withToolErrors('complete_reminder', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'reminders:update');

      const em = await getEM();
      const reminder = await em.findOne(ReminderEntity, { id, user: userId });

      if (!reminder) {
        throw new NotFoundError('Reminder not found');
      }

      reminder.isCompleted = true;
      reminder.updatedAt = new Date();
      await em.flush();

      logger.info({ msg: 'MCP: complete_reminder', userId, reminderId: id });

      return createStructuredToolResult({ reminder });
    })
  );

  /**
   * delete_reminder - Delete a reminder
   */
  server.registerTool(
    'delete_reminder',
    {
      title: 'Delete Reminder',
      description: 'Delete a reminder permanently',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: true,
        idempotent: true,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Reminder ID'),
      },
      outputSchema: {
        success: z.boolean(),
        message: z.string(),
      },
    },
    withToolErrors('delete_reminder', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'reminders:delete');

      const em = await getEM();
      const reminder = await em.findOne(ReminderEntity, { id, user: userId });

      if (!reminder) {
        throw new NotFoundError('Reminder not found');
      }

      await em.remove(reminder).flush();

      logger.info({ msg: 'MCP: delete_reminder', userId, reminderId: id });

      return createStructuredToolResult({
        success: true,
        message: 'Reminder deleted successfully',
      });
    })
  );
}
