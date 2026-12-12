/**
 * MCP Notification Tools
 * Tools for reading and acknowledging in-app notifications via Model Context Protocol
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getEM } from '@/lib/db';
import { NotificationEntity } from '@/entities/Notification.entity';
import { logger } from '@/lib/logger';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import {
  createStructuredToolResult,
  createToolAnnotations,
  requireMcpScope,
  withToolErrors,
} from './common';

export function registerNotificationTools(server: McpServer): void {
  /**
   * list_notifications - List the user's in-app notifications
   */
  server.registerTool(
    'list_notifications',
    {
      title: 'List Notifications',
      description:
        "List the authenticated user's in-app notifications, newest first. Returns { notifications, total, count, offset, hasMore, nextOffset }; total counts all matches, and when hasMore is true pass nextOffset as offset to get the next page. Use unreadOnly=true to get only unread notifications.",
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        unreadOnly: z
          .boolean()
          .optional()
          .default(false)
          .describe('Only return unread notifications'),
        limit: z.number().int().min(1).max(100).optional().default(20).describe('Page size'),
        offset: z.number().int().min(0).optional().default(0).describe('Number of items to skip'),
      },
      outputSchema: {
        notifications: z.array(z.any()),
        total: z.number(),
        count: z.number(),
        offset: z.number(),
        hasMore: z.boolean(),
        nextOffset: z.number().optional(),
      },
    },
    withToolErrors(
      'list_notifications',
      async ({ unreadOnly = false, limit = 20, offset = 0 }, extra) => {
        const { userId } = requireMcpScope(extra, 'notifications:read');

        const em = await getEM();

        const filter: FilterQuery<NotificationEntity> = { user: userId };
        if (unreadOnly) {
          filter.isRead = false;
        }

        const [notifications, total] = await em.findAndCount(NotificationEntity, filter, {
          limit,
          offset,
          orderBy: { createdAt: QueryOrder.DESC },
          populate: ['reminder'],
        });

        const count = notifications.length;
        const hasMore = offset + count < total;

        logger.info({ msg: 'MCP: list_notifications', userId, count, total });

        return createStructuredToolResult({
          notifications,
          total,
          count,
          offset,
          hasMore,
          ...(hasMore ? { nextOffset: offset + count } : {}),
        });
      }
    )
  );

  /**
   * mark_notification_read - Mark one notification, or all, as read
   */
  server.registerTool(
    'mark_notification_read',
    {
      title: 'Mark Notification Read',
      description:
        'Mark in-app notifications as read. Provide exactly one of: id (a notification UUID from list_notifications) to mark a single notification, or all=true to mark every unread notification as read. Safe to repeat. Returns { id, isRead } for a single notification, or { all: true } when marking all.',
      annotations: createToolAnnotations({ readOnly: false, destructive: false, idempotent: true }),
      inputSchema: {
        id: z.string().uuid().optional().describe('Notification ID to mark as read'),
        all: z.literal(true).optional().describe('Set to true to mark all notifications as read'),
      },
      outputSchema: {
        id: z.string().optional(),
        isRead: z.boolean().optional(),
        all: z.boolean().optional(),
      },
    },
    withToolErrors('mark_notification_read', async ({ id, all }, extra) => {
      const { userId } = requireMcpScope(extra, 'notifications:update');

      if ((id === undefined) === (all === undefined)) {
        throw new ValidationError('Provide exactly one of id or all=true');
      }

      const em = await getEM();

      if (all) {
        await em.nativeUpdate(
          NotificationEntity,
          { user: userId, isRead: false },
          { isRead: true, updatedAt: new Date() }
        );

        logger.info({ msg: 'MCP: mark_notification_read', userId, all: true });

        return createStructuredToolResult({ all: true });
      }

      const notification = await em.findOne(NotificationEntity, { id, user: userId });

      if (!notification) {
        throw new NotFoundError('Notification not found');
      }

      notification.isRead = true;
      notification.updatedAt = new Date();

      await em.persist(notification).flush();

      logger.info({ msg: 'MCP: mark_notification_read', userId, id });

      return createStructuredToolResult({ id: notification.id, isRead: true });
    })
  );
}
