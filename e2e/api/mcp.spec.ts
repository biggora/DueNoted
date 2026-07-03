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
        resources: {},
        prompts: {},
      },
    });
    expect(Array.isArray(data.supportedProtocolVersions)).toBe(true);
  });

  test('POST /api/mcp supports initialize and discovery methods', async ({ apiClient }) => {
    const commonHeaders = { 'x-api-key': mcpApiKey };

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
          resources: {},
          prompts: {},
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

    const resourcesResponse = await apiClient.post('/api/mcp', {
      headers: commonHeaders,
      data: {
        jsonrpc: '2.0',
        id: 3,
        method: 'resources/list',
      },
    });

    expect(await resourcesResponse.json()).toMatchObject({
      jsonrpc: '2.0',
      id: 3,
      result: { resources: [] },
    });

    const promptsResponse = await apiClient.post('/api/mcp', {
      headers: commonHeaders,
      data: {
        jsonrpc: '2.0',
        id: 4,
        method: 'prompts/list',
      },
    });

    expect(await promptsResponse.json()).toMatchObject({
      jsonrpc: '2.0',
      id: 4,
      result: { prompts: [] },
    });
  });
});
