/**
 * MCP API E2E Tests
 * End-to-end tests for Model Context Protocol discovery endpoints
 */

import { test, expect } from '../lib/fixtures';
import packageJson from '../../package.json';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { UserEntity, UserRole } from '@/entities/User.entity';
import { generateApiKey } from '@/lib/api-key';
import { getEM } from '@/lib/db';

let mcpApiKey = '';
let readOnlyApiKey = '';

const MCP_ACCEPT = 'application/json, text/event-stream';

test.beforeAll(async () => {
  process.env.DATABASE_URL = 'file:./data/noteme.db';
  process.env.DB_TYPE = 'sqlite';

  const em = await getEM();
  let user = await em.findOne(UserEntity, { email: 'mcp-e2e@example.com' });

  if (!user) {
    user = em.create(UserEntity, {
      email: 'mcp-e2e@example.com',
      passwordHash: 'e2e-password-hash',
      name: 'MCP E2E',
      role: UserRole.USER,
      locale: 'en',
      theme: 'system',
      currency: 'USD',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as never);

    await em.persist(user).flush();
  }

  const apiKey = await generateApiKey('MCP E2E Key', ApiKeyPermission.FULL_ACCESS, user.id);
  mcpApiKey = apiKey.plainKey ?? '';

  expect(mcpApiKey).toMatch(/^sk_[a-f0-9]{48}$/);

  const readOnlyKey = await generateApiKey(
    'MCP E2E Read-only Key',
    ApiKeyPermission.READ_ONLY,
    user.id
  );
  readOnlyApiKey = readOnlyKey.plainKey ?? '';
});

test.describe('MCP API', () => {
  test('GET /api/mcp should return 401 without authentication for standard requests', async ({
    apiClient,
  }) => {
    const response = await apiClient.get('/api/mcp');

    expect(response.status()).toBe(401);
  });

  test('GET /api/mcp should reject SSE handshake without authentication challenge', async ({
    apiClient,
  }) => {
    const response = await apiClient.get('/api/mcp', {
      headers: { Accept: 'text/event-stream' },
    });

    expect(response.status()).toBe(405);
    expect(response.headers()['allow']).toContain('POST');
    expect(response.headers()['allow']).toContain('DELETE');
  });

  test('GET /api/mcp health check returns MCP metadata with authentication', async ({
    apiClient,
  }) => {
    const response = await apiClient.get('/api/mcp', {
      headers: { 'x-api-key': mcpApiKey },
    });

    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data).toMatchObject({
      name: 'duenoted',
      authenticated: true,
      capabilities: {
        tools: {},
      },
    });
    expect(Array.isArray(data.supportedProtocolVersions)).toBe(true);
  });

  test('POST /api/mcp supports initialize and discovery methods', async ({ apiClient }) => {
    const commonHeaders = { 'x-api-key': mcpApiKey, Accept: MCP_ACCEPT };

    const initializeResponse = await apiClient.post('/api/mcp', {
      headers: commonHeaders,
      data: {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: {
            name: 'playwright',
            version: packageJson.version,
          },
        },
      },
    });

    expect(initializeResponse.status()).toBe(200);
    const initializeBody = await initializeResponse.json();
    expect(initializeBody).toMatchObject({
      jsonrpc: '2.0',
      id: 1,
      result: {
        serverInfo: {
          name: 'duenoted',
          version: packageJson.version,
        },
        capabilities: {
          tools: {},
        },
      },
    });

    const initializedResponse = await apiClient.post('/api/mcp', {
      headers: commonHeaders,
      data: {
        jsonrpc: '2.0',
        method: 'notifications/initialized',
      },
    });

    expect(initializedResponse.status()).toBe(202);
    expect(await initializedResponse.text()).toBe('');

    const toolsResponse = await apiClient.post('/api/mcp', {
      headers: commonHeaders,
      data: {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
      },
    });

    expect(toolsResponse.ok()).toBeTruthy();
    const toolsBody = await toolsResponse.json();
    expect(Array.isArray(toolsBody.result.tools)).toBe(true);
    expect(toolsBody.result.tools).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'list_subscriptions',
          description: expect.any(String),
          inputSchema: expect.objectContaining({ type: 'object' }),
        }),
        expect.objectContaining({
          name: 'mark_subscription_paid',
          description: expect.any(String),
          inputSchema: expect.objectContaining({ type: 'object' }),
        }),
        expect.objectContaining({
          name: 'validate_subscription_payload',
          description: expect.any(String),
          inputSchema: expect.objectContaining({ type: 'object' }),
        }),
      ])
    );

    const pingResponse = await apiClient.post('/api/mcp', {
      headers: commonHeaders,
      data: { jsonrpc: '2.0', id: 3, method: 'ping' },
    });

    expect(await pingResponse.json()).toMatchObject({ jsonrpc: '2.0', id: 3, result: {} });

    const unknownResponse = await apiClient.post('/api/mcp', {
      headers: commonHeaders,
      data: { jsonrpc: '2.0', id: 4, method: 'does/not/exist' },
    });

    expect(await unknownResponse.json()).toMatchObject({
      jsonrpc: '2.0',
      id: 4,
      error: { code: -32601 },
    });
  });

  test('POST /api/mcp requires the Streamable HTTP Accept header', async ({ apiClient }) => {
    const response = await apiClient.post('/api/mcp', {
      headers: { 'x-api-key': mcpApiKey },
      data: { jsonrpc: '2.0', id: 1, method: 'ping' },
    });

    expect(response.status()).toBe(406);
  });

  test('POST /api/mcp returns 401 without a key', async ({ apiClient }) => {
    const response = await apiClient.post('/api/mcp', {
      headers: { Accept: MCP_ACCEPT },
      data: { jsonrpc: '2.0', id: 1, method: 'ping' },
    });

    expect(response.status()).toBe(401);
    expect((await response.json()).error.code).toBe(-32001);
  });

  test('tools/call enforces scopes inside the tools as isError results', async ({ apiClient }) => {
    const headers = { 'x-api-key': readOnlyApiKey, Accept: MCP_ACCEPT };

    const readResponse = await apiClient.post('/api/mcp', {
      headers,
      data: {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'list_reminders', arguments: {} },
      },
    });

    expect((await readResponse.json()).result.isError).toBeFalsy();

    const writeResponse = await apiClient.post('/api/mcp', {
      headers,
      data: {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
          name: 'create_reminder',
          arguments: { title: 'Denied', dueDate: '2026-06-30T00:00:00.000Z' },
        },
      },
    });

    const writeBody = await writeResponse.json();
    expect(writeBody.result.isError).toBe(true);
    expect(writeBody.result.content[0].text).toContain('missing scope: reminders:create');
  });

  test('DELETE /api/mcp is a no-op acknowledgement in stateless mode', async ({ apiClient }) => {
    const response = await apiClient.delete('/api/mcp', {
      headers: { 'x-api-key': mcpApiKey },
    });

    expect(response.status()).toBe(200);
  });
});
