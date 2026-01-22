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

// Mock dependencies
vi.mock('@/lib/db');
vi.mock('@/lib/logger');

describe('MCP Reminder Tools', () => {
  let mockServer: McpServer;
  let mockEm: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    persistAndFlush: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    removeAndFlush: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEm = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      persistAndFlush: vi.fn(),
      persist: vi.fn(),
      flush: vi.fn(),
      removeAndFlush: vi.fn(),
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
    persistAndFlush: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    removeAndFlush: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEm = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      persistAndFlush: vi.fn(),
      persist: vi.fn(),
      flush: vi.fn(),
      removeAndFlush: vi.fn(),
    };
    vi.mocked(getEM).mockResolvedValue(mockEm as never);

    mockServer = {
      registerTool: vi.fn(),
    } as unknown as McpServer;

    registerSubscriptionTools(mockServer);
  });

  it('should register 6 subscription tools', () => {
    expect(mockServer.registerTool).toHaveBeenCalledTimes(6);
  });

  it('should register list_subscriptions tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('list_subscriptions');
  });

  it('should register create_subscription tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('create_subscription');
  });
});

describe('MCP Document Tools', () => {
  let mockServer: McpServer;
  let mockEm: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    persistAndFlush: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    removeAndFlush: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEm = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      persistAndFlush: vi.fn(),
      persist: vi.fn(),
      flush: vi.fn(),
      removeAndFlush: vi.fn(),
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
});

describe('MCP Utility Tools', () => {
  let mockServer: McpServer;
  let mockEm: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    persistAndFlush: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    removeAndFlush: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEm = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      persistAndFlush: vi.fn(),
      persist: vi.fn(),
      flush: vi.fn(),
      removeAndFlush: vi.fn(),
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

  it('should register search tool', () => {
    const calls = vi.mocked(mockServer.registerTool).mock.calls;
    const toolNames = calls.map((call) => call[0]);

    expect(toolNames).toContain('search');
  });
});
