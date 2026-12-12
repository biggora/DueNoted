/**
 * MCP Tools Unit Tests
 * Tests for reminder, subscription, and document tools
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerReminderTools } from '@/lib/mcp/tools/reminders';
import { registerSubscriptionTools } from '@/lib/mcp/tools/subscriptions';
import { registerDocumentTools } from '@/lib/mcp/tools/documents';
import { registerUtilityTools } from '@/lib/mcp/tools/utility';
import { registerNotificationTools } from '@/lib/mcp/tools/notifications';
import { getEM } from '@/lib/db';
import { CategoryEntity } from '@/entities/Category.entity';
import { NotificationEntity } from '@/entities/Notification.entity';
import { DocumentTypeEntity } from '@/entities/DocumentType.entity';
import { getUpcomingItems } from '@/lib/stats/upcoming';

// Mock dependencies
vi.mock('@/lib/db');
vi.mock('@/lib/logger');
vi.mock('@/lib/stats/upcoming');
vi.mock('@/database/services/SubscriptionService');

type SafeParseSchema = {
  description?: string;
  safeParse: (value: unknown) => { success: boolean; data?: unknown };
};

type ToolConfig = {
  description: string;
  inputSchema: Record<string, SafeParseSchema>;
};

type ToolHandler = (args: unknown, extra: unknown) => Promise<unknown>;
function mcpExtra(permission: string, userId = 'user-123') {
  return { authInfo: { extra: { userId, role: 'user', permission } } };
}

type RegisteredToolCall = [string, ToolConfig, ToolHandler];

function getRegisteredTool(server: McpServer, name: string) {
  const calls = vi.mocked(server.registerTool).mock.calls as unknown as RegisteredToolCall[];
  const call = calls.find(([toolName]) => toolName === name);

  expect(call).toBeDefined();

  if (!call) {
    throw new Error(`Tool ${name} was not registered`);
  }

  return {
    config: call[1],
    handler: call[2],
  };
}

describe('MCP Reminder Tools', () => {
  let mockServer: McpServer;
  let mockEm: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEm = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      persist: vi.fn(),
      flush: vi.fn(),
      remove: vi.fn(() => ({ flush: vi.fn() })),
    };
    vi.mocked(getEM).mockResolvedValue(mockEm as never);

    // Create a minimal mock server
    mockServer = {
      registerTool: vi.fn(),
    } as unknown as McpServer;

    registerReminderTools(mockServer);
  });

  it('should register 6 reminder tools', () => {
    expect(mockServer.registerTool).toHaveBeenCalledTimes(6);
  });

  it('should register list_reminders tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('list_reminders');
  });

  it('should register get_reminder tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('get_reminder');
  });

  it('should register create_reminder tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('create_reminder');
  });

  it('should register update_reminder tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('update_reminder');
  });

  it('should register complete_reminder tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('complete_reminder');
  });

  it('should register delete_reminder tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('delete_reminder');
  });
});

describe('MCP Subscription Tools', () => {
  let mockServer: McpServer;
  let mockEm: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEm = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      persist: vi.fn(),
      flush: vi.fn(),
      remove: vi.fn(() => ({ flush: vi.fn() })),
    };
    vi.mocked(getEM).mockResolvedValue(mockEm as never);

    mockServer = {
      registerTool: vi.fn(),
    } as unknown as McpServer;

    registerSubscriptionTools(mockServer);
  });

  it('should register 9 subscription tools', () => {
    expect(mockServer.registerTool).toHaveBeenCalledTimes(9);
  });

  it('should register subscription discovery tools', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('list_subscriptions');
    expect(toolNames).toContain('create_subscription');
    expect(toolNames).toContain('update_subscription');
    expect(toolNames).toContain('archive_subscription');
    expect(toolNames).toContain('delete_subscription');
    expect(toolNames).toContain('mark_subscription_paid');
    expect(toolNames).toContain('create_or_update_subscription');
    expect(toolNames).toContain('validate_subscription_payload');
  });

  it('should guide create_subscription category selection through list_categories', () => {
    const { config } = getRegisteredTool(mockServer, 'create_subscription');

    expect(config.description).toContain('list_categories');
  });

  it('should default create_subscription reminder fields for omitted values', () => {
    const { config } = getRegisteredTool(mockServer, 'create_subscription');

    expect(config.inputSchema.reminderLeadTime.safeParse(undefined).data).toBe(3);
    expect(config.inputSchema.reminderRepeat.safeParse(undefined).data).toBe('once_daily');
  });

  it('should guide create_or_update_subscription category selection and create-mode reminder defaults', () => {
    const { config } = getRegisteredTool(mockServer, 'create_or_update_subscription');

    expect(config.description).toContain('list_categories');
    expect(config.description).toContain('create');
    expect(config.inputSchema.reminderLeadTime.description).toContain('defaults to 3');
    expect(config.inputSchema.reminderRepeat.description).toContain('defaults to once_daily');
    expect(config.inputSchema.reminderLeadTime.safeParse(undefined).data).toBeUndefined();
    expect(config.inputSchema.reminderRepeat.safeParse(undefined).data).toBeUndefined();
  });
});

describe('MCP Document Tools', () => {
  let mockServer: McpServer;
  let mockEm: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEm = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      persist: vi.fn(),
      flush: vi.fn(),
      remove: vi.fn(() => ({ flush: vi.fn() })),
    };
    vi.mocked(getEM).mockResolvedValue(mockEm as never);

    mockServer = {
      registerTool: vi.fn(),
    } as unknown as McpServer;

    registerDocumentTools(mockServer);
  });

  it('should register 6 document tools', () => {
    expect(mockServer.registerTool).toHaveBeenCalledTimes(6);
  });

  it('should register list_documents tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('list_documents');
  });

  it('should register create_document tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('create_document');
  });

  it('should describe create_document reminder fields and defaults', () => {
    const { config } = getRegisteredTool(mockServer, 'create_document');

    expect(config.description).toContain('reminderLeadTime');
    expect(config.description).toContain('reminderRepeat');
    expect(config.description).toContain('defaults');
  });

  it('should default create_document reminder fields for omitted values', () => {
    const { config } = getRegisteredTool(mockServer, 'create_document');

    expect(config.inputSchema.reminderLeadTime.safeParse(undefined).data).toBe('3m');
    expect(config.inputSchema.reminderRepeat.safeParse(undefined).data).toBe('weekly');
  });

  it('should list the user and system document types sorted by name', async () => {
    const { handler } = getRegisteredTool(mockServer, 'list_document_types');
    const types = [{ id: 't1', name: 'Passport', isSystem: true }];

    mockEm.find.mockResolvedValueOnce(types);

    const result = (await handler({}, mcpExtra('read-only', 'user-9'))) as {
      structuredContent: unknown;
    };

    expect(mockEm.find).toHaveBeenCalledWith(
      DocumentTypeEntity,
      { $or: [{ user: 'user-9' }, { isSystem: true }] },
      { orderBy: { name: 'ASC' } }
    );
    expect(result.structuredContent).toEqual({ documentTypes: types });
  });

  it('should require the document-types:read scope', async () => {
    const { handler } = getRegisteredTool(mockServer, 'list_document_types');

    await expect(handler({}, {})).rejects.toThrow('User context not found');
  });
});

describe('MCP Utility Tools', () => {
  let mockServer: McpServer;
  let mockEm: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEm = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      persist: vi.fn(),
      flush: vi.fn(),
      remove: vi.fn(() => ({ flush: vi.fn() })),
    };
    vi.mocked(getEM).mockResolvedValue(mockEm as never);

    mockServer = {
      registerTool: vi.fn(),
    } as unknown as McpServer;

    registerUtilityTools(mockServer);
  });

  it('should register 5 utility tools', () => {
    expect(mockServer.registerTool).toHaveBeenCalledTimes(5);
  });

  it('should register get_summary tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('get_summary');
  });

  it('should register list_categories tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('list_categories');
  });

  it('should query user and system categories with stable ordering', async () => {
    const { handler } = getRegisteredTool(mockServer, 'list_categories');
    const userId = 'user-123';
    const orderBy = { sortOrder: 'ASC', name: 'ASC' };

    mockEm.find.mockResolvedValueOnce([]);

    await handler({}, mcpExtra('read-only', userId));

    expect(mockEm.find).toHaveBeenCalledWith(
      CategoryEntity,
      { $or: [{ isSystem: true }, { user: userId }] },
      { orderBy }
    );
  });

  it('should reject a read-only key on a write tool with a missing scope error', async () => {
    const reminders = { registerTool: vi.fn() } as unknown as McpServer;
    registerReminderTools(reminders);
    const { handler } = getRegisteredTool(reminders, 'create_reminder');

    await expect(
      handler({ title: 'x', dueDate: '2026-06-30T00:00:00.000Z' }, mcpExtra('read-only'))
    ).rejects.toThrow('missing scope: reminders:create');
    expect(mockEm.create).not.toHaveBeenCalled();
  });

  it('should create a user-owned category and never a system one', async () => {
    const { handler } = getRegisteredTool(mockServer, 'create_category');
    const created = { id: 'cat-1', name: 'Pets', color: '#112233' };
    const flush = vi.fn();

    mockEm.create.mockReturnValueOnce(created);
    mockEm.persist.mockReturnValueOnce({ flush });

    const result = (await handler(
      { name: 'Pets', color: '#112233', icon: 'paw' },
      mcpExtra('sync', 'user-7')
    )) as { structuredContent: unknown };

    expect(mockEm.create).toHaveBeenCalledWith(
      CategoryEntity,
      expect.objectContaining({
        name: 'Pets',
        color: '#112233',
        icon: 'paw',
        isSystem: false,
        user: 'user-7',
      })
    );
    expect(flush).toHaveBeenCalled();
    expect(result.structuredContent).toEqual({ category: created });
  });

  it('should reject an invalid category color', async () => {
    const { handler } = getRegisteredTool(mockServer, 'create_category');

    await expect(
      handler({ name: 'Pets', color: 'red' }, mcpExtra('full-access'))
    ).rejects.toThrow();
    expect(mockEm.create).not.toHaveBeenCalled();
  });

  it('should tell the agent to reuse categories from list_categories', () => {
    const { config } = getRegisteredTool(mockServer, 'create_category');

    expect(config.description).toContain('list_categories');
  });

  it('should reject create_category with a read-only key', async () => {
    const { handler } = getRegisteredTool(mockServer, 'create_category');

    await expect(
      handler({ name: 'Pets', color: '#112233' }, mcpExtra('read-only'))
    ).rejects.toThrow('missing scope: categories:create');
    expect(mockEm.create).not.toHaveBeenCalled();
  });

  it('should return upcoming items for the calling user only', async () => {
    const { handler } = getRegisteredTool(mockServer, 'get_upcoming');
    const items = [{ id: 's1', type: 'subscription', name: 'Netflix' }];

    vi.mocked(getUpcomingItems).mockResolvedValueOnce(items as never);

    const result = (await handler({ limit: 3 }, mcpExtra('read-only', 'user-5'))) as {
      structuredContent: unknown;
    };

    expect(getUpcomingItems).toHaveBeenCalledWith(mockEm, 'user-5', { limit: 3 });
    expect(result.structuredContent).toEqual({ items });
  });

  it('should default get_upcoming limit to 5', async () => {
    const { handler, config } = getRegisteredTool(mockServer, 'get_upcoming');

    vi.mocked(getUpcomingItems).mockResolvedValueOnce([]);

    await handler({}, mcpExtra('read-only'));

    expect(config.inputSchema.limit.safeParse(undefined).data).toBe(5);
    expect(getUpcomingItems).toHaveBeenCalledWith(mockEm, 'user-123', { limit: 5 });
  });

  it('should reject calls without auth context', async () => {
    const { handler } = getRegisteredTool(mockServer, 'search');

    await expect(handler({ query: 'x' }, {})).rejects.toThrow('User context not found');
  });

  it('should register search tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('search');
  });
});

describe('MCP Notification Tools', () => {
  let mockServer: McpServer;
  let mockEm: {
    findAndCount: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    nativeUpdate: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
  };
  let flush: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    flush = vi.fn();
    mockEm = {
      findAndCount: vi.fn(),
      findOne: vi.fn(),
      nativeUpdate: vi.fn(),
      persist: vi.fn(() => ({ flush })),
    };
    vi.mocked(getEM).mockResolvedValue(mockEm as never);

    mockServer = { registerTool: vi.fn() } as unknown as McpServer;
    registerNotificationTools(mockServer);
  });

  it('should register 2 notification tools', () => {
    expect(mockServer.registerTool).toHaveBeenCalledTimes(2);
  });

  it('should list notifications newest first, filtered by user', async () => {
    const { handler } = getRegisteredTool(mockServer, 'list_notifications');
    const rows = [{ id: 'n1' }, { id: 'n2' }];

    mockEm.findAndCount.mockResolvedValueOnce([rows, 5]);

    const result = (await handler(
      { unreadOnly: true, limit: 2, offset: 0 },
      mcpExtra('read-only', 'user-1')
    )) as { structuredContent: unknown };

    expect(mockEm.findAndCount).toHaveBeenCalledWith(
      NotificationEntity,
      { user: 'user-1', isRead: false },
      { limit: 2, offset: 0, orderBy: { createdAt: 'DESC' }, populate: ['reminder'] }
    );
    expect(result.structuredContent).toEqual({
      notifications: rows,
      total: 5,
      count: 2,
      offset: 0,
      hasMore: true,
      nextOffset: 2,
    });
  });

  it('should not filter by read state by default and omit nextOffset on the last page', async () => {
    const { handler } = getRegisteredTool(mockServer, 'list_notifications');

    mockEm.findAndCount.mockResolvedValueOnce([[{ id: 'n3' }], 3]);

    const result = (await handler({ limit: 20, offset: 2 }, mcpExtra('read-only'))) as {
      structuredContent: Record<string, unknown>;
    };

    expect(mockEm.findAndCount).toHaveBeenCalledWith(
      NotificationEntity,
      { user: 'user-123' },
      expect.objectContaining({ limit: 20, offset: 2 })
    );
    expect(result.structuredContent.hasMore).toBe(false);
    expect(result.structuredContent).not.toHaveProperty('nextOffset');
  });

  it('should mark a single notification read for the calling user', async () => {
    const { handler } = getRegisteredTool(mockServer, 'mark_notification_read');
    const id = '11111111-1111-4111-8111-111111111111';
    const notification = { id, isRead: false, updatedAt: new Date(0) };

    mockEm.findOne.mockResolvedValueOnce(notification);

    const result = (await handler({ id }, mcpExtra('full-access', 'user-2'))) as {
      structuredContent: unknown;
    };

    expect(mockEm.findOne).toHaveBeenCalledWith(NotificationEntity, { id, user: 'user-2' });
    expect(notification.isRead).toBe(true);
    expect(flush).toHaveBeenCalled();
    expect(result.structuredContent).toEqual({ id, isRead: true });
  });

  it('should fail when the notification does not belong to the caller', async () => {
    const { handler } = getRegisteredTool(mockServer, 'mark_notification_read');

    mockEm.findOne.mockResolvedValueOnce(null);

    await expect(
      handler({ id: '11111111-1111-4111-8111-111111111111' }, mcpExtra('full-access'))
    ).rejects.toThrow('Notification not found');
    expect(flush).not.toHaveBeenCalled();
  });

  it('should mark all unread notifications of the caller as read', async () => {
    const { handler } = getRegisteredTool(mockServer, 'mark_notification_read');

    const result = (await handler({ all: true }, mcpExtra('full-access', 'user-3'))) as {
      structuredContent: unknown;
    };

    expect(mockEm.nativeUpdate).toHaveBeenCalledWith(
      NotificationEntity,
      { user: 'user-3', isRead: false },
      { isRead: true, updatedAt: expect.any(Date) }
    );
    expect(result.structuredContent).toEqual({ all: true });
  });

  it('should require exactly one of id or all', async () => {
    const { handler } = getRegisteredTool(mockServer, 'mark_notification_read');

    await expect(handler({}, mcpExtra('full-access'))).rejects.toThrow('exactly one of id or all');
    await expect(
      handler({ id: '11111111-1111-4111-8111-111111111111', all: true }, mcpExtra('full-access'))
    ).rejects.toThrow('exactly one of id or all');
    expect(mockEm.nativeUpdate).not.toHaveBeenCalled();
    expect(mockEm.findOne).not.toHaveBeenCalled();
  });

  it('should reject mark_notification_read with a read-only key', async () => {
    const { handler } = getRegisteredTool(mockServer, 'mark_notification_read');

    await expect(handler({ all: true }, mcpExtra('read-only'))).rejects.toThrow(
      'missing scope: notifications:update'
    );
    expect(mockEm.nativeUpdate).not.toHaveBeenCalled();
  });
});
