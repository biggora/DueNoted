/**
 * MCP API Route
 * Main endpoint for Model Context Protocol server
 *
 * This route handles MCP JSON-RPC requests for tools, resources, and prompts.
 * Supports both stateless and session-based operation.
 *
 * @see https://spec.modelcontextprotocol.io/
 */

import { NextRequest, NextResponse } from 'next/server';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { createMcpServer, getMcpServerInfo } from '@/lib/mcp/server';
import { validateMcpAuth, canWrite } from '@/lib/mcp/auth';
import { createMcpTransport, extractSessionId, closeSession } from '@/lib/mcp/transport';
import { AuthError } from '@/lib/errors';
import { logger } from '@/lib/logger';

/**
 * POST /api/mcp
 *
 * Handles MCP JSON-RPC requests:
 * - initialize: Start a new session
 * - tools/list: List available tools
 * - tools/call: Execute a tool
 * - resources/list: List available resources
 * - prompts/list: List available prompts
 */
export const POST = async function (req: NextRequest) {
  const startTime = Date.now();

  // Validate authentication
  const auth = await validateMcpAuth(req);
  if (!auth) {
    throw new AuthError('Invalid or missing MCP credentials. Use x-api-key header.');
  }

  const body = await req.json();
  const sessionId =
    extractSessionId(req as unknown as import('http').IncomingMessage) || body.sessionId;

  // Log incoming request
  logger.info({
    msg: 'MCP request received',
    method: body.method,
    sessionId: sessionId || 'new',
    userId: auth.userId,
  });

  // Handle initialize request
  if (isInitializeRequest(body)) {
    const serverInfo = getMcpServerInfo();

    logger.info({
      msg: 'MCP initialize request',
      userId: auth.userId,
      clientInfo: body.params?.clientInfo,
    });

    return NextResponse.json({
      jsonrpc: '2.0',
      id: (body as { id?: string | number }).id,
      result: {
        protocolVersion: serverInfo.protocolVersion,
        serverInfo: {
          name: serverInfo.name,
          version: serverInfo.version,
        },
        capabilities: serverInfo.capabilities,
      },
    });
  }

  // Check for permission on write operations
  if (body.method === 'tools/call' && !canWrite(auth)) {
    logger.warn({
      msg: 'MCP write operation denied',
      userId: auth.userId,
      toolName: body.params?.name,
    });

    return NextResponse.json({
      jsonrpc: '2.0',
      id: (body as { id?: string | number }).id,
      error: {
        code: -32600,
        message: 'Write operations require FULL_ACCESS permission',
      },
    });
  }

  // Create MCP server and transport
  const mcpServer = createMcpServer();
  const transport = createMcpTransport(auth, sessionId);

  // Handle cleanup on request close
  req.signal.onabort = () => {
    transport.close();
  };

  // Connect server to transport
  await mcpServer.connect(transport);

  // Create a mock response object for the transport
  let responseStatus = 200;
  let responseBody: string | null = null;
  const responseHeaders = new Headers();

  const mockResponse = {
    statusCode: 200,
    statusMessage: 'OK',
    setHeader(name: string, value: string) {
      responseHeaders.set(name, value);
    },
    getHeaders() {
      return Object.fromEntries(responseHeaders.entries());
    },
    once(_event: string, _listener: (...args: unknown[]) => void) {
      // No-op for Next.js
    },
    writeHead(statusCode: number, _statusMessage?: string) {
      responseStatus = statusCode;
    },
    end(data: string) {
      responseBody = data;
    },
  };

  // Handle the request
  try {
    await transport.handleRequest(
      {
        body,
        headers: Object.fromEntries(req.headers.entries()),
      } as unknown as import('http').IncomingMessage,
      mockResponse as unknown as import('http').ServerResponse
    );

    const duration = Date.now() - startTime;
    logger.info({
      msg: 'MCP request completed',
      method: body.method,
      duration: `${duration}ms`,
      userId: auth.userId,
    });

    // Return the response
    if (responseBody) {
      return NextResponse.json(JSON.parse(responseBody), {
        status: responseStatus,
        headers: responseHeaders,
      });
    }

    // If no body, return a JSON-RPC response
    return NextResponse.json({
      jsonrpc: '2.0',
      id: (body as { id?: string | number }).id,
      result: { success: true },
    });
  } catch (error: unknown) {
    const duration = Date.now() - startTime;
    logger.error({
      msg: 'MCP request error',
      method: body.method,
      error: String(error),
      duration: `${duration}ms`,
      userId: auth.userId,
    });

    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: (body as { id?: string | number }).id,
        error: {
          code: -32603,
          message: error instanceof Error ? error.message : 'Internal error',
        },
      },
      { status: 500 }
    );
  }
};

/**
 * GET /api/mcp
 *
 * Server-Sent Events endpoint for streaming responses (optional)
 * Also serves as health check for MCP endpoint
 */
export const GET = async function (req: NextRequest) {
  const auth = await validateMcpAuth(req);
  if (!auth) {
    throw new AuthError('Invalid or missing MCP credentials');
  }

  // Health check / info endpoint
  return NextResponse.json({
    ...getMcpServerInfo(),
    authenticated: true,
    userId: auth.userId,
  });
};

/**
 * DELETE /api/mcp
 *
 * Close an active MCP session
 */
export const DELETE = async function (req: NextRequest) {
  const auth = await validateMcpAuth(req);
  if (!auth) {
    throw new AuthError('Invalid or missing MCP credentials');
  }

  const sessionId = extractSessionId(req as unknown as import('http').IncomingMessage);
  if (sessionId) {
    closeSession(sessionId);
    logger.info({
      msg: 'MCP session closed via DELETE',
      sessionId,
      userId: auth.userId,
    });
  }

  return NextResponse.json({
    jsonrpc: '2.0',
    result: { success: true },
  });
};
