/**
 * MCP route tests
 * Drive the real route and SDK transport with real Request objects.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { getEM } from '@/lib/db';
import { validateMcpAuth } from '@/lib/mcp/auth';
import { AuditAction, logSecurityEvent } from '@/lib/audit-logger';
import { resetRateLimitMap } from '@/lib/rate-limit';
import { DELETE, GET, POST } from './route';

vi.mock('@/lib/db');
vi.mock('@/lib/logger');
vi.mock('@/lib/mcp/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/mcp/auth')>()),
  validateMcpAuth: vi.fn(),
}));

vi.mock('@/lib/audit-logger', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/audit-logger')>()),
  logSecurityEvent: vi.fn(),
}));

const mockValidateMcpAuth = vi.mocked(validateMcpAuth);

function authAs(permission: ApiKeyPermission) {
  mockValidateMcpAuth.mockResolvedValue({ userId: 'user-123', role: 'user', permission });
}

function mcpRequest(body: unknown, method: 'POST' | 'DELETE' = 'POST') {
  return new NextRequest('http://localhost/api/mcp', {
    method,
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'x-api-key': 'dn_test',
    },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}

function rpc(method: string, params?: Record<string, unknown>, id: number = 1) {
  return { jsonrpc: '2.0', id, method, ...(params ? { params } : {}) };
}

async function callTool(name: string, args: Record<string, unknown> = {}) {
  const res = await POST(mcpRequest(rpc('tools/call', { name, arguments: args })));
  expect(res.status).toBe(200);
  const json = await res.json();
  return json.result as {
    isError?: boolean;
    content: Array<{ text: string }>;
    structuredContent?: unknown;
  };
}

describe('MCP route', () => {
  const mockEm = { find: vi.fn(), count: vi.fn(), create: vi.fn(), persist: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    authAs(ApiKeyPermission.READ_ONLY);
    mockEm.find.mockResolvedValue([]);
    mockEm.count.mockResolvedValue(0);
    vi.mocked(getEM).mockResolvedValue(mockEm as never);
  });

  it('returns 401 JSON-RPC error without a valid key', async () => {
    mockValidateMcpAuth.mockResolvedValue(null);

    const res = await POST(mcpRequest(rpc('ping')));

    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe(-32001);
  });

  it('returns 401 on DELETE without a valid key', async () => {
    mockValidateMcpAuth.mockResolvedValue(null);

    const res = await DELETE(mcpRequest(undefined, 'DELETE'));

    expect(res.status).toBe(401);
  });

  it('handles initialize', async () => {
    const res = await POST(
      mcpRequest(
        rpc('initialize', {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'test', version: '1.0.0' },
        })
      )
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.result.serverInfo.name).toBe('duenoted');
    expect(json.result.capabilities.tools).toBeDefined();
    expect(json.result.capabilities.resources).toBeUndefined();
    expect(json.result.capabilities.prompts).toBeUndefined();
  });

  it('acknowledges notifications/initialized with 202', async () => {
    const res = await POST(mcpRequest({ jsonrpc: '2.0', method: 'notifications/initialized' }));

    expect(res.status).toBe(202);
  });

  it('answers ping with an empty result', async () => {
    const res = await POST(mcpRequest(rpc('ping')));

    expect(res.status).toBe(200);
    expect((await res.json()).result).toEqual({});
  });

  it('lists all 28 tools with JSON input schemas', async () => {
    const res = await POST(mcpRequest(rpc('tools/list')));
    const { tools } = (await res.json()).result as {
      tools: Array<{ name: string; inputSchema: { type: string } }>;
    };

    expect(tools).toHaveLength(28);
    expect(tools.every((tool) => tool.inputSchema.type === 'object')).toBe(true);
    expect(tools.map((tool) => tool.name)).toContain('create_or_update_subscription');
  });

  it('runs read tools with a read-only key', async () => {
    const result = await callTool('list_reminders');

    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toEqual({ reminders: [], total: 0 });
  });

  it('rejects write tools with a read-only key as an isError result', async () => {
    const result = await callTool('create_reminder', {
      title: 'Pay rent',
      dueDate: '2026-06-30T00:00:00.000Z',
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('missing scope: reminders:create');
    expect(mockEm.create).not.toHaveBeenCalled();
  });

  it('denies delete with a sync key', async () => {
    authAs(ApiKeyPermission.SYNC);

    const denied = await callTool('delete_reminder', {
      id: '11111111-1111-4111-8111-111111111111',
    });

    expect(denied.isError).toBe(true);
    expect(denied.content[0].text).toContain('missing scope: reminders:delete');
  });

  it('requires create and update scopes for create_or_update_subscription', async () => {
    authAs(ApiKeyPermission.SYNC);

    const result = await callTool('create_or_update_subscription', {
      mode: 'create',
      name: 'Streaming',
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('missing scope: subscriptions:update');
  });

  it('validates subscription payloads for read-only keys without touching the database', async () => {
    const result = await callTool('validate_subscription_payload', {
      mode: 'create',
      payload: {
        name: 'Streaming',
        amount: 9.99,
        currency: 'USD',
        billingCycle: 'monthly',
        startDate: '2026-06-30T00:00:00.000Z',
      },
    });

    expect(result.structuredContent).toMatchObject({ valid: true, mode: 'create' });
    expect(getEM).not.toHaveBeenCalled();
  });

  it('returns JSON-RPC -32601 for unknown methods', async () => {
    const res = await POST(mcpRequest(rpc('does/not/exist')));

    expect((await res.json()).error.code).toBe(-32601);
  });

  it('requires the Accept header the Streamable HTTP spec mandates', async () => {
    const req = new NextRequest('http://localhost/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': 'dn_test' },
      body: JSON.stringify(rpc('ping')),
    });

    const res = await POST(req);

    expect(res.status).toBe(406);
  });

  it('accepts DELETE in stateless mode', async () => {
    const res = await DELETE(mcpRequest(undefined, 'DELETE'));

    expect(res.status).toBe(200);
  });

  it('keeps GET as server info and 405 for SSE probes', async () => {
    const info = await GET(new NextRequest('http://localhost/api/mcp', { method: 'GET' }));
    expect((await info.json()).authenticated).toBe(true);

    const sse = await GET(
      new NextRequest('http://localhost/api/mcp', {
        method: 'GET',
        headers: { accept: 'text/event-stream' },
      })
    );
    expect(sse.status).toBe(405);
  });
});

const KEY_A = 'sk_aaaa0000000000000000000000000000000000000000000001';
const KEY_B = 'sk_bbbb0000000000000000000000000000000000000000000002';

function makeRequest(method: string, headers: Record<string, string>) {
  return new NextRequest('http://localhost/api/mcp', {
    method,
    headers: {
      ...(method === 'POST'
        ? { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }
        : {}),
      'x-forwarded-for': '10.0.0.1',
      ...headers,
    },
    ...(method === 'POST'
      ? { body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }) }
      : {}),
  });
}

const post = (headers: Record<string, string>) => POST(makeRequest('POST', headers));

describe('/api/mcp rate limiting', () => {
  const envBackup = {
    skip: process.env.SKIP_RATE_LIMIT,
    perKey: process.env.MCP_RATE_LIMIT,
    perIp: process.env.API_KEY_RATE_LIMIT_PER_IP,
  };

  const restoreEnv = (name: string, value: string | undefined) => {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  };

  beforeEach(() => {
    resetRateLimitMap();
    vi.mocked(validateMcpAuth).mockReset();
    vi.mocked(validateMcpAuth).mockResolvedValue({
      userId: 'user-1',
      role: 'user',
      permission: ApiKeyPermission.READ_ONLY,
    });
    vi.mocked(logSecurityEvent).mockClear();
    process.env.SKIP_RATE_LIMIT = 'false';
    process.env.MCP_RATE_LIMIT = '3';
    process.env.API_KEY_RATE_LIMIT_PER_IP = '100';
  });

  afterEach(() => {
    restoreEnv('SKIP_RATE_LIMIT', envBackup.skip);
    restoreEnv('MCP_RATE_LIMIT', envBackup.perKey);
    restoreEnv('API_KEY_RATE_LIMIT_PER_IP', envBackup.perIp);
  });

  it('allows requests under the limit', async () => {
    for (let i = 0; i < 3; i++) {
      const res = await post({ 'x-api-key': KEY_A });
      expect(res.status).toBe(200);
    }
  });

  it('returns a JSON-RPC 429 with Retry-After over the limit, before auth runs', async () => {
    for (let i = 0; i < 3; i++) await post({ 'x-api-key': KEY_A });
    const authCalls = vi.mocked(validateMcpAuth).mock.calls.length;

    const res = await post({ 'x-api-key': KEY_A });

    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('60');
    expect(await res.json()).toEqual({
      jsonrpc: '2.0',
      error: { code: -32029, message: 'Too many requests' },
    });
    expect(vi.mocked(validateMcpAuth).mock.calls.length).toBe(authCalls);
  });

  it('limits Authorization: Bearer keys per key', async () => {
    for (let i = 0; i < 3; i++) await post({ authorization: `Bearer ${KEY_A}` });

    const res = await post({ authorization: `Bearer ${KEY_A}` });
    expect(res.status).toBe(429);
  });

  it('shares the bucket between x-api-key and Bearer for the same key', async () => {
    for (let i = 0; i < 3; i++) await post({ 'x-api-key': KEY_A });

    const res = await post({ authorization: `Bearer ${KEY_A}` });
    expect(res.status).toBe(429);
  });

  it('does not limit a different key prefix', async () => {
    for (let i = 0; i < 4; i++) await post({ 'x-api-key': KEY_A });

    const res = await post({ 'x-api-key': KEY_B });
    expect(res.status).toBe(200);
  });

  it('audits with RATE_LIMIT_EXCEEDED and never the full key', async () => {
    for (let i = 0; i < 4; i++) await post({ 'x-api-key': KEY_A });

    expect(logSecurityEvent).toHaveBeenCalledWith(
      null,
      AuditAction.RATE_LIMIT_EXCEEDED,
      'MCP rate limit exceeded',
      expect.anything(),
      {
        metadata: { ip: '10.0.0.1', pathname: '/api/mcp', scope: 'key', keyPrefix: 'sk_aaaa' },
      }
    );
    expect(JSON.stringify(vi.mocked(logSecurityEvent).mock.calls)).not.toContain(KEY_A);
  });

  it('applies the per-IP limit even without an API key', async () => {
    process.env.API_KEY_RATE_LIMIT_PER_IP = '2';
    await post({});
    await post({});

    const res = await post({});
    expect(res.status).toBe(429);
    expect(logSecurityEvent).toHaveBeenCalledWith(
      null,
      AuditAction.RATE_LIMIT_EXCEEDED,
      'MCP rate limit exceeded',
      expect.anything(),
      { metadata: expect.objectContaining({ scope: 'ip', keyPrefix: undefined }) }
    );
  });

  it('limits DELETE', async () => {
    for (let i = 0; i < 3; i++) await DELETE(makeRequest('DELETE', { 'x-api-key': KEY_A }));

    const res = await DELETE(makeRequest('DELETE', { 'x-api-key': KEY_A }));
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('60');
  });

  it('limits GET but not the SSE 405 probe', async () => {
    for (let i = 0; i < 3; i++) await GET(makeRequest('GET', { 'x-api-key': KEY_A }));

    const sse = await GET(makeRequest('GET', { 'x-api-key': KEY_A, accept: 'text/event-stream' }));
    expect(sse.status).toBe(405);

    const res = await GET(makeRequest('GET', { 'x-api-key': KEY_A }));
    expect(res.status).toBe(429);
  });

  it('is disabled when SKIP_RATE_LIMIT is true', async () => {
    process.env.SKIP_RATE_LIMIT = 'true';

    for (let i = 0; i < 10; i++) {
      const res = await post({ 'x-api-key': KEY_A });
      expect(res.status).toBe(200);
    }
  });
});
