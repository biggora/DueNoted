/**
 * MCP API Route
 * Main endpoint for Model Context Protocol server
 *
 * Authenticates the API key, then hands the request to the SDK's stateless
 * Streamable HTTP transport. Permission checks live in the tools.
 *
 * @see https://spec.modelcontextprotocol.io/
 */

import { NextRequest, NextResponse } from 'next/server';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js';
import { mcpScopesForPermission, type McpAuthResult, validateMcpAuth } from '@/lib/mcp/auth';
import { createMcpServer, getMcpServerInfo } from '@/lib/mcp/server';
import { logger } from '@/lib/logger';
import { AuditAction, logSecurityEvent } from '@/lib/audit-logger';
import {
  checkRateLimit,
  getApiKeyBucketId,
  getClientIp,
  getRateLimitFromEnv,
} from '@/lib/rate-limit';

function createUnauthorizedResponse(message: string) {
  return NextResponse.json(
    {
      jsonrpc: '2.0',
      error: { code: -32001, message },
    },
    { status: 401 }
  );
}

function toAuthInfo(auth: McpAuthResult): AuthInfo {
  return {
    token: '',
    clientId: auth.userId,
    scopes: mcpScopesForPermission(auth.permission),
    extra: { userId: auth.userId, role: auth.role, permission: auth.permission },
  };
}

/**
 * Serve one request with a fresh server and stateless transport.
 * JSON response mode resolves with a fully built Response, so closing afterwards cannot truncate it.
 */
async function handleMcpRequest(req: NextRequest, auth: McpAuthResult): Promise<Response> {
  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    return await transport.handleRequest(req, { authInfo: toAuthInfo(auth) });
  } catch (error: unknown) {
    logger.error({
      msg: 'MCP request error',
      method: req.method,
      error: String(error),
      userId: auth.userId,
    });

    return NextResponse.json(
      { jsonrpc: '2.0', error: { code: -32603, message: 'Internal error' } },
      { status: 500 }
    );
  } finally {
    await server.close().catch(() => undefined);
  }
}

/**
 * Rate limit by client IP, then by API-key prefix. Runs before validateMcpAuth
 * so unauthenticated floods never reach the DB lookup or bcrypt.
 */
async function enforceMcpRateLimit(req: NextRequest): Promise<NextResponse | null> {
  if (process.env.SKIP_RATE_LIMIT === 'true') return null;

  const ip = getClientIp(req);
  let apiKey = req.headers.get('x-api-key');
  if (!apiKey) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) apiKey = authHeader.slice(7);
  }
  const keyPrefix = apiKey ? getApiKeyBucketId(apiKey) : undefined;

  let scope: 'ip' | 'key' | null = null;
  if (checkRateLimit(`mcp:ip:${ip}`, getRateLimitFromEnv('API_KEY_RATE_LIMIT_PER_IP', 120))) {
    scope = 'ip';
  } else if (
    keyPrefix &&
    checkRateLimit(`mcp:key:${keyPrefix}`, getRateLimitFromEnv('MCP_RATE_LIMIT', 100))
  ) {
    scope = 'key';
  }
  if (!scope) return null;

  logger.warn({ msg: 'MCP rate limit exceeded', ip, scope, keyPrefix });
  await logSecurityEvent(
    null,
    AuditAction.RATE_LIMIT_EXCEEDED,
    'MCP rate limit exceeded',
    req as unknown as Request,
    { metadata: { ip, pathname: '/api/mcp', scope, keyPrefix } }
  );
  return NextResponse.json(
    { jsonrpc: '2.0', error: { code: -32029, message: 'Too many requests' } },
    { status: 429, headers: { 'Retry-After': '60' } }
  );
}

export const POST = async function (req: NextRequest) {
  const limited = await enforceMcpRateLimit(req);
  if (limited) return limited;

  const auth = await validateMcpAuth(req);
  if (!auth) {
    return createUnauthorizedResponse('Invalid or missing MCP credentials. Use x-api-key header.');
  }

  return handleMcpRequest(req, auth);
};

export const GET = async function (req: NextRequest) {
  if (req.headers.get('accept')?.includes('text/event-stream')) {
    return new NextResponse(null, {
      status: 405,
      headers: {
        Allow: 'POST, DELETE',
      },
    });
  }

  const limited = await enforceMcpRateLimit(req);
  if (limited) return limited;

  const auth = await validateMcpAuth(req);
  if (!auth) {
    return NextResponse.json(
      {
        success: false,
        message: 'Invalid or missing MCP credentials',
      },
      { status: 401 }
    );
  }

  return NextResponse.json({
    ...getMcpServerInfo(),
    authenticated: true,
    userId: auth.userId,
  });
};

export const DELETE = async function (req: NextRequest) {
  const limited = await enforceMcpRateLimit(req);
  if (limited) return limited;

  const auth = await validateMcpAuth(req);
  if (!auth) {
    return createUnauthorizedResponse('Invalid or missing MCP credentials');
  }

  return handleMcpRequest(req, auth);
};
