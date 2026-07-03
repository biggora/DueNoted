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
import { getEM } from '@/lib/db';
import { CategoryEntity } from '@/entities/Category.entity';

// Mock dependencies
vi.mock('@/lib/db');
vi.mock('@/lib/logger');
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

  it('should register 5 document tools', () => {
    expect(mockServer.registerTool).toHaveBeenCalledTimes(5);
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

  it('should register 3 utility tools', () => {
    expect(mockServer.registerTool).toHaveBeenCalledTimes(3);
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

    await handler({}, { userId });

    expect(mockEm.find).toHaveBeenCalledWith(
      CategoryEntity,
      { $or: [{ isSystem: true }, { user: userId }] },
      { orderBy }
    );
  });

  it('should register search tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('search');
  });
});
