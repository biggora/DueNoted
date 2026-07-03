import { describe, expect, it, vi } from 'vitest';
import packageJson from '../../../package.json';
import {
  getMcpServerInfo,
  invokeMcpMethod,
  isReadOnlyMcpTool,
  listMcpTools,
} from '@/lib/mcp/server';

vi.mock('@/lib/logger');

describe('MCP server helpers', () => {
  it('returns protocol metadata with tool, resource, and prompt capabilities', () => {
    const info = getMcpServerInfo();

    expect(info.name).toBe('duenoted');
    expect(info.version).toBe(packageJson.version);
    expect(info.protocolVersion).toBeTruthy();
    expect(info.capabilities).toMatchObject({
      tools: {},
      resources: {},
      prompts: {},
    });
    expect(info.supportedProtocolVersions.length).toBeGreaterThan(0);
  });

  it('lists registered tools with typed subscription discovery entries', async () => {
    const result = (await invokeMcpMethod({
      id: 1,
      jsonrpc: '2.0',
      method: 'tools/list',
    } as never)) as { tools: Array<{ name: string; inputSchema: { type: string } }> };

    const toolNames = result.tools.map((tool) => tool.name);

    expect(toolNames).toContain('list_subscriptions');
    expect(toolNames).toContain('create_subscription');
    expect(toolNames).toContain('update_subscription');
    expect(toolNames).toContain('archive_subscription');
    expect(toolNames).toContain('delete_subscription');
    expect(toolNames).toContain('mark_subscription_paid');
    expect(toolNames).toContain('create_or_update_subscription');
    expect(toolNames).toContain('validate_subscription_payload');
    expect(result.tools.every((tool) => tool.inputSchema.type === 'object')).toBe(true);
  });

  it('marks read-only tools for permission checks', () => {
    const tools = listMcpTools();

    expect(tools.some((tool) => tool.name === 'list_subscriptions')).toBe(true);
    expect(isReadOnlyMcpTool('list_subscriptions')).toBe(true);
    expect(isReadOnlyMcpTool('validate_subscription_payload')).toBe(true);
    expect(isReadOnlyMcpTool('create_subscription')).toBe(false);
  });

  it('validates subscription payloads without requiring database access', async () => {
    const successResult = (await invokeMcpMethod({
      id: 2,
      jsonrpc: '2.0',
      method: 'tools/call',
      params: {
        name: 'validate_subscription_payload',
        arguments: {
          mode: 'create',
          payload: {
            name: 'Streaming',
            amount: 9.99,
            currency: 'USD',
            billingCycle: 'monthly',
            startDate: '2026-06-30T00:00:00.000Z',
          },
        },
      },
    } as never)) as { structuredContent: { valid: boolean; mode: string } };

    expect(successResult.structuredContent).toMatchObject({
      valid: true,
      mode: 'create',
    });

    const failureResult = (await invokeMcpMethod({
      id: 3,
      jsonrpc: '2.0',
      method: 'tools/call',
      params: {
        name: 'validate_subscription_payload',
        arguments: {
          mode: 'create',
          payload: {
            amount: -1,
          },
        },
      },
    } as never)) as { isError: boolean; content: Array<{ text: string }> };

    expect(failureResult.isError).toBe(true);
    expect(failureResult.content[0].text).toContain('"valid": false');
  });
});
