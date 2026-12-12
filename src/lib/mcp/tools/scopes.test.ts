/**
 * Table-driven scope enforcement and error-hygiene tests.
 * Drives every registered tool through a real MCP server, client and in-memory transport.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js';
import { getEM } from '@/lib/db';
import { createMcpServer } from '@/lib/mcp/server';

vi.mock('@/lib/db');
vi.mock('@/lib/logger');
vi.mock('@/database/services/SubscriptionService');

const ID = '11111111-1111-4111-8111-111111111111';
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222';

type Permission = 'read-only' | undefined;

interface ScopeCase {
  tool: string;
  minimalValidArgs: Record<string, unknown>;
  deniedPermission: Permission;
  expectedScope: string;
}

const read = (tool: string, expectedScope: string, args: Record<string, unknown> = {}) => ({
  tool,
  minimalValidArgs: args,
  deniedPermission: undefined as Permission,
  expectedScope,
});

const write = (tool: string, expectedScope: string, args: Record<string, unknown> = {}) => ({
  tool,
  minimalValidArgs: args,
  deniedPermission: 'read-only' as Permission,
  expectedScope,
});

const SCOPE_CASES: ScopeCase[] = [
  read('list_reminders', 'reminders:read'),
  read('get_reminder', 'reminders:read', { id: ID }),
  write('create_reminder', 'reminders:create', {
    title: 'Pay rent',
    dueDate: '2030-01-01T00:00:00.000Z',
  }),
  write('update_reminder', 'reminders:update', { id: ID }),
  write('complete_reminder', 'reminders:update', { id: ID }),
  write('delete_reminder', 'reminders:delete', { id: ID }),
  read('list_subscriptions', 'subscriptions:read'),
  read('get_subscription', 'subscriptions:read', { id: ID }),
  write('create_subscription', 'subscriptions:create', {
    name: 'Netflix',
    amount: 10,
    billingCycle: 'monthly',
    startDate: '2030-01-01T00:00:00.000Z',
  }),
  write('update_subscription', 'subscriptions:update', { id: ID }),
  write('archive_subscription', 'subscriptions:update', { id: ID }),
  write('delete_subscription', 'subscriptions:delete', { id: ID }),
  write('mark_subscription_paid', 'subscriptions:update', { id: ID }),
  write('create_or_update_subscription', 'subscriptions:create', { name: 'Netflix' }),
  read('validate_subscription_payload', 'subscriptions:read', { payload: {} }),
  read('list_document_types', 'document-types:read'),
  read('list_documents', 'documents:read'),
  read('get_document', 'documents:read', { id: ID }),
  write('create_document', 'documents:create', {
    name: 'Passport',
    type: 'passport',
    expiryDate: '2030-01-01T00:00:00.000Z',
  }),
  write('update_document', 'documents:update', { id: ID }),
  write('delete_document', 'documents:delete', { id: ID }),
  read('list_notifications', 'notifications:read'),
  write('mark_notification_read', 'notifications:update', { all: true }),
  read('get_summary', 'stats:read'),
  read('list_categories', 'categories:read'),
  write('create_category', 'categories:create', { name: 'Fun', color: '#3B82F6' }),
  read('get_upcoming', 'stats:read'),
  read('search', 'subscriptions:read', { query: 'x' }),
];

async function connect(extra: Record<string, unknown>) {
  const server = createMcpServer();
  const client = new Client({ name: 'test', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

  // InMemoryTransport drops authInfo from client messages; inject it through the public hook.
  const authInfo: AuthInfo = { token: 'test', clientId: 'test', scopes: [], extra };
  const deliver = serverTransport.onmessage;
  serverTransport.onmessage = (message, info) => deliver?.(message, { ...info, authInfo });

  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

function textOf(result: Awaited<ReturnType<Client['callTool']>>): string {
  const content = result.content as Array<{ type: string; text?: string }>;
  return content.map((part) => part.text ?? '').join('');
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('MCP tool scope enforcement', () => {
  it('covers exactly the registered tools', async () => {
    const { client, close } = await connect({ userId: 'user-1', role: 'user' });
    const { tools } = await client.listTools();
    await close();

    expect(tools).toHaveLength(28);
    expect(SCOPE_CASES.map((c) => c.tool).sort()).toEqual(tools.map((t) => t.name).sort());
  });

  it.each(SCOPE_CASES)(
    '$tool is denied without $expectedScope and never touches the database',
    async ({ tool, minimalValidArgs, deniedPermission, expectedScope }) => {
      const { client, close } = await connect({
        userId: 'user-1',
        role: 'user',
        permission: deniedPermission,
      });

      const result = await client.callTool({ name: tool, arguments: minimalValidArgs });
      await close();

      expect(result.isError).toBe(true);
      expect(textOf(result)).toBe(`missing scope: ${expectedScope}`);
      expect(getEM).not.toHaveBeenCalled();
    }
  );
});

describe('MCP tool error hygiene', () => {
  const fullAccess = { userId: 'user-1', role: 'user', permission: 'full-access' };

  it('replaces non-AppError failures with a generic message', async () => {
    vi.mocked(getEM).mockRejectedValue(
      new Error('SQLITE_CONSTRAINT: FOREIGN KEY constraint failed on table categories')
    );
    const { client, close } = await connect(fullAccess);

    const result = await client.callTool({ name: 'get_reminder', arguments: { id: ID } });
    await close();

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('Internal error');
    expect(textOf(result)).not.toContain('SQLITE');
    expect(textOf(result)).not.toContain('categories');
  });

  it('passes AppError messages through unchanged', async () => {
    vi.mocked(getEM).mockResolvedValue({ findOne: vi.fn().mockResolvedValue(null) } as never);
    const { client, close } = await connect(fullAccess);

    const result = await client.callTool({ name: 'get_reminder', arguments: { id: ID } });
    await close();

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('Reminder not found');
  });
});

describe('MCP subscription category ownership', () => {
  const fullAccess = { userId: 'user-1', role: 'user', permission: 'full-access' };
  const args = {
    name: 'Netflix',
    amount: 10,
    billingCycle: 'monthly',
    startDate: '2030-01-01T00:00:00.000Z',
    categoryId: CATEGORY_ID,
  };

  function mockEm(category: unknown) {
    const flush = vi.fn();
    const em = {
      findOne: vi.fn().mockResolvedValueOnce(category).mockResolvedValue({ id: 'sub-1' }),
      create: vi.fn().mockReturnValue({ id: 'sub-1' }),
      persist: vi.fn().mockReturnValue({ flush }),
      flush,
    };
    vi.mocked(getEM).mockResolvedValue(em as never);
    return em;
  }

  it('rejects create_subscription with another user private category', async () => {
    const em = mockEm({ id: CATEGORY_ID, isSystem: false, user: { id: 'someone-else' } });
    const { client, close } = await connect(fullAccess);

    const result = await client.callTool({ name: 'create_subscription', arguments: args });
    await close();

    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('Category not found');
    expect(em.create).not.toHaveBeenCalled();
    expect(em.persist).not.toHaveBeenCalled();
    expect(em.flush).not.toHaveBeenCalled();
  });

  it('rejects create_subscription with a missing category', async () => {
    const em = mockEm(null);
    const { client, close } = await connect(fullAccess);

    const result = await client.callTool({ name: 'create_subscription', arguments: args });
    await close();

    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('Category not found');
    expect(em.flush).not.toHaveBeenCalled();
  });

  it('rejects update_subscription with another user private category', async () => {
    const em = mockEm({ id: 'sub-1', user: { id: 'user-1' } });
    em.findOne.mockReset();
    em.findOne
      .mockResolvedValueOnce({ id: 'sub-1', user: { id: 'user-1' } })
      .mockResolvedValueOnce({ id: CATEGORY_ID, isSystem: false, user: { id: 'someone-else' } });
    const { client, close } = await connect(fullAccess);

    const result = await client.callTool({
      name: 'update_subscription',
      arguments: { id: ID, categoryId: CATEGORY_ID },
    });
    await close();

    expect(result.isError).toBe(true);
    expect(textOf(result)).toBe('Category not found');
    expect(em.flush).not.toHaveBeenCalled();
  });

  it('accepts an owned category', async () => {
    const em = mockEm({ id: CATEGORY_ID, isSystem: false, user: { id: 'user-1' } });
    const { client, close } = await connect(fullAccess);

    const result = await client.callTool({ name: 'create_subscription', arguments: args });
    await close();

    expect(result.isError).toBeFalsy();
    expect(em.flush).toHaveBeenCalledTimes(1);
  });

  it('accepts a system category', async () => {
    const em = mockEm({ id: CATEGORY_ID, isSystem: true });
    const { client, close } = await connect(fullAccess);

    const result = await client.callTool({ name: 'create_subscription', arguments: args });
    await close();

    expect(result.isError).toBeFalsy();
    expect(em.flush).toHaveBeenCalledTimes(1);
  });
});
