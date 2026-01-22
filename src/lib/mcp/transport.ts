/**
 * MCP Transport Module
 * HTTP transport setup for Model Context Protocol server
 */

import { randomBytes } from 'crypto';
import type { IncomingMessage } from 'http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { McpAuthResult } from './auth';
import { logger } from '@/lib/logger';

/**
 * Session storage for active MCP connections
 * In production with multiple instances, this should use Redis or similar
 */
const sessions = new Map<string, StreamableHTTPServerTransport>();

/**
 * Generate a random session ID
 *
 * @returns Random session ID string
 */
export function generateSessionId(): string {
  return randomBytes(16).toString('hex');
}

/**
 * Create a new MCP transport instance with user context
 *
 * @param auth - Authentication result with user info
 * @param sessionId - Optional existing session ID to reuse
 * @returns Configured transport instance
 */
export function createMcpTransport(
  auth: McpAuthResult,
  sessionId?: string
): StreamableHTTPServerTransport {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: sessionId ? undefined : generateSessionId,
    enableJsonResponse: true,
    onsessioninitialized: (id) => {
      sessions.set(id, transport);
      logger.info({
        msg: 'MCP session initialized',
        sessionId: id,
        userId: auth.userId,
      });
    },
    onsessionclosed: (id) => {
      sessions.delete(id);
      logger.info({
        msg: 'MCP session closed',
        sessionId: id,
        userId: auth.userId,
      });
    },
  });

  // Attach user context to transport for tool handlers
  (
    transport as {
      userContext?: { userId: string; role: string; permission: string };
      sessionId?: string;
      createdAt?: number;
    }
  ).userContext = {
    userId: auth.userId,
    role: auth.role,
    permission: auth.permission,
  };

  // Handle transport close
  transport.onclose = () => {
    const sid = (transport as { sessionId?: string }).sessionId;
    if (sid) {
      sessions.delete(sid);
    }
  };

  return transport;
}

/**
 * Get an existing transport by session ID
 *
 * @param sessionId - The session ID to look up
 * @returns The transport instance, or undefined if not found
 */
export function getTransport(sessionId: string): StreamableHTTPServerTransport | undefined {
  return sessions.get(sessionId);
}

/**
 * Close and remove a session
 *
 * @param sessionId - The session ID to close
 */
export function closeSession(sessionId: string): void {
  const transport = sessions.get(sessionId);
  if (transport) {
    transport.close();
    sessions.delete(sessionId);
  }
}

/**
 * Extract session ID from incoming request
 *
 * @param req - The incoming HTTP request
 * @returns Session ID if present, undefined otherwise
 */
export function extractSessionId(req: IncomingMessage): string | undefined {
  const headers = req.headers as Record<string, string>;
  return headers['mcp-session-id'];
}

/**
 * Clean up expired sessions (should be called periodically)
 *
 * @param maxAgeMs - Maximum age in milliseconds (default: 30 minutes)
 */
export function cleanupExpiredSessions(maxAgeMs: number = 30 * 60 * 1000): number {
  const now = Date.now();
  let cleaned = 0;

  for (const [sessionId, transport] of sessions.entries()) {
    const createdAt = (transport as { createdAt?: number }).createdAt || 0;
    if (now - createdAt > maxAgeMs) {
      transport.close();
      sessions.delete(sessionId);
      cleaned++;
    }
  }

  if (cleaned > 0) {
    logger.info({ msg: 'Cleaned up expired MCP sessions', count: cleaned });
  }

  return cleaned;
}
