import { describe, expect, it, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import packageJson from '../../../package.json';
import { createMcpServer, getMcpServerInfo } from '@/lib/mcp/server';

vi.mock('@/lib/logger');

describe('MCP server helpers', () => {
  it('returns protocol metadata with the tools capability only', () => {
    const info = getMcpServerInfo();

    expect(info.name).toBe('duenoted');
    expect(info.version).toBe(packageJson.version);
    expect(info.protocolVersion).toBeTruthy();
    expect(info.capabilities).toEqual({ tools: {} });
    expect(info.supportedProtocolVersions.length).toBeGreaterThan(0);
  });

  it('registers the expected tools with object input schemas', async () => {
    const server = createMcpServer();
    const client = new Client({ name: 'test', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const { tools } = await client.listTools();
    const names = tools.map((tool) => tool.name);

    expect(tools).toHaveLength(28);
    expect(names).toEqual(
      expect.arrayContaining([
        'list_subscriptions',
        'create_subscription',
        'update_subscription',
        'archive_subscription',
        'delete_subscription',
        'mark_subscription_paid',
        'create_or_update_subscription',
        'validate_subscription_payload',
      ])
    );
    expect(tools.every((tool) => tool.inputSchema.type === 'object')).toBe(true);

    await client.close();
    await server.close();
  });
});
