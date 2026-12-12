/**
 * MCP API Route
 * Main endpoint for Model Context Protocol server
 *
 * This route handles MCP JSON-RPC requests for tools, resources, and prompts.
 *
 * @see https://spec.modelcontextprotocol.io/
 */

import { NextRequest, NextResponse } from 'next/server';
import { canWrite, hasMcpScope, type McpScope, validateMcpAuth } from '@/lib/mcp/auth';
import { closeSession } from '@/lib/mcp/transport';
import {
  getMcpServerInfo,
  invokeMcpMethod,
  isReadOnlyMcpTool,
  listMcpTools,
} from '@/lib/mcp/server';
import { logger } from '@/lib/logger';
import { AuditAction, logSecurityEvent } from '@/lib/audit-logger';
import {
  checkRateLimit,
  getApiKeyBucketId,
  getClientIp,
  getRateLimitFromEnv,
} from '@/lib/rate-limit';

type JsonRpcId = string | number | null;

interface JsonRpcRequestBody {
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
  sessionId?: string;
}

function createResultResponse(id: JsonRpcId | undefined, result: unknown) {
  return NextResponse.json({
    jsonrpc: '2.0',
    ...(id !== undefined ? { id } : {}),
    result,
  });
}

function createErrorResponse(
  id: JsonRpcId | undefined,
  code: number,
  message: string,
  status: number = 200,
  data?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      jsonrpc: '2.0',
      ...(id !== undefined ? { id } : {}),
      error: {
        code,
        message,
        ...(data ? { data } : {}),
      },
    },
    { status }
  );
}

function isJsonRpcRequestBody(body: unknown): body is JsonRpcRequestBody {
  return !!body && typeof body === 'object' && 'method' in body && typeof body.method === 'string';
}

function requiredScopeForTool(toolName: string): McpScope | null {
  switch (toolName) {
    case 'list_subscriptions':
    case 'get_subscription':
    case 'validate_subscription_payload':
      return 'subscriptions:read';
    case 'create_subscription':
      return 'subscriptions:create';
    case 'update_subscription':
    case 'archive_subscription':
    case 'mark_subscription_paid':
      return 'subscriptions:update';
    case 'delete_subscription':
      return 'subscriptions:delete';
    default:
      return null;
  }
}

function createMissingScopeResponse(
  id: JsonRpcId | undefined,
  requiredScope: McpScope,
  toolName: string
) {
  return createErrorResponse(id, -32003, `missing scope: ${requiredScope}`, 200, {
    code: 'FORBIDDEN_ERROR',
    requiredScope,
    tool: toolName,
  });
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
  const response = createErrorResponse(undefined, -32029, 'Too many requests', 429);
  response.headers.set('Retry-After', '60');
  return response;
}

export const POST = async function (req: NextRequest) {
  const startTime = Date.now();

  const limited = await enforceMcpRateLimit(req);
  if (limited) return limited;

  const auth = await validateMcpAuth(req);
  if (!auth) {
    return createErrorResponse(
      undefined,
      -32001,
      'Invalid or missing MCP credentials. Use x-api-key header.',
      401
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return createErrorResponse(undefined, -32700, 'Invalid JSON body', 400);
  }

  if (!isJsonRpcRequestBody(body)) {
    return createErrorResponse(undefined, -32600, 'Invalid JSON-RPC request', 400);
  }

  const sessionId = req.headers.get('mcp-session-id') || body.sessionId;

  logger.info({
    msg: 'MCP request received',
    method: body.method,
    sessionId: sessionId || 'stateless',
    userId: auth.userId,
  });

  try {
    let result: unknown;

    switch (body.method) {
      case 'initialize':
        result = await invokeMcpMethod(body, auth, sessionId);
        break;
      case 'initialized':
      case 'notifications/initialized':
        return new NextResponse(null, { status: 202 });
      case 'tools/list': {
        const toolListResult = await invokeMcpMethod(body, auth, sessionId);
        result =
          toolListResult &&
          typeof toolListResult === 'object' &&
          'tools' in toolListResult &&
          Array.isArray(toolListResult.tools)
            ? toolListResult
            : { tools: listMcpTools() };
        break;
      }
      case 'resources/list':
        result = { resources: [] };
        break;
      case 'resources/templates/list':
        result = { resourceTemplates: [] };
        break;
      case 'prompts/list':
        result = { prompts: [] };
        break;
      case 'tools/call': {
        const toolName = typeof body.params?.name === 'string' ? body.params.name : undefined;
        if (!toolName) {
          return createErrorResponse(body.id, -32602, 'tools/call requires a tool name');
        }

        const requiredScope = requiredScopeForTool(toolName);
        if (requiredScope && !hasMcpScope(auth, requiredScope)) {
          logger.warn({
            msg: 'MCP scope check failed',
            userId: auth.userId,
            toolName,
            requiredScope,
          });

          return createMissingScopeResponse(body.id, requiredScope, toolName);
        }

        if (!requiredScope && !canWrite(auth) && !isReadOnlyMcpTool(toolName)) {
          logger.warn({
            msg: 'MCP write operation denied',
            userId: auth.userId,
            toolName,
          });

          return createErrorResponse(
            body.id,
            -32600,
            'Write operations require FULL_ACCESS permission'
          );
        }

        result = await invokeMcpMethod(body, auth, sessionId);
        break;
      }
      default:
        return createErrorResponse(body.id, -32601, `Method not found: ${body.method}`);
    }

    const duration = Date.now() - startTime;
    logger.info({
      msg: 'MCP request completed',
      method: body.method,
      duration: `${duration}ms`,
      userId: auth.userId,
    });

    return createResultResponse(body.id, result);
  } catch (error: unknown) {
    const duration = Date.now() - startTime;

    logger.error({
      msg: 'MCP request error',
      method: body.method,
      error: String(error),
      duration: `${duration}ms`,
      userId: auth.userId,
    });

    return createErrorResponse(
      body.id,
      -32603,
      error instanceof Error ? error.message : 'Internal error',
      500
    );
  }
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
    return createErrorResponse(undefined, -32001, 'Invalid or missing MCP credentials', 401);
  }

  const sessionId = req.headers.get('mcp-session-id');
  if (sessionId) {
    closeSession(sessionId);
    logger.info({
      msg: 'MCP session closed via DELETE',
      sessionId,
      userId: auth.userId,
    });
  }

  return createResultResponse(undefined, {});
};
