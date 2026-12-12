import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { DELETE, GET, POST } from './route';
import { validateMcpAuth } from '@/lib/mcp/auth';
import { AuditAction, logSecurityEvent } from '@/lib/audit-logger';
import { resetRateLimitMap } from '@/lib/rate-limit';

vi.mock('@/lib/mcp/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/mcp/auth')>('@/lib/mcp/auth');
  return {
    ...actual,
    validateMcpAuth: vi.fn(),
  };
});

vi.mock('@/lib/mcp/server', () => ({
  getMcpServerInfo: vi.fn().mockReturnValue({ name: 'test' }),
  invokeMcpMethod: vi.fn().mockResolvedValue({ tools: [] }),
  isReadOnlyMcpTool: vi.fn().mockReturnValue(true),
  listMcpTools: vi.fn().mockReturnValue([]),
}));

vi.mock('@/lib/mcp/transport', () => ({
  closeSession: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock('@/lib/audit-logger', async () => {
  const actual = await vi.importActual<typeof import('@/lib/audit-logger')>('@/lib/audit-logger');
  return { ...actual, logSecurityEvent: vi.fn() };
});

const KEY_A = 'sk_aaaa0000000000000000000000000000000000000000000001';
const KEY_B = 'sk_bbbb0000000000000000000000000000000000000000000002';

function makeRequest(method: string, headers: Record<string, string>) {
  return new NextRequest('http://localhost/api/mcp', {
    method,
    headers: { 'x-forwarded-for': '10.0.0.1', ...headers },
    ...(method === 'POST'
      ? { body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) }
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
      permission: 'READ_ONLY',
    } as never);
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
