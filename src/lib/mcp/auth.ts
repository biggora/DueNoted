/**
 * MCP Authentication Module
 * Handles API Key validation for MCP server requests
 */

import type { NextRequest } from 'next/server';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { logger } from '@/lib/logger';
import { scopesForPermission, type ApiScope } from '@/lib/api-scopes';

export type McpScope = ApiScope;

/**
 * Result of MCP authentication
 */
export interface McpAuthResult {
  userId: string;
  role: string;
  permission: ApiKeyPermission;
}

/**
 * Validate MCP request authentication via API Key
 *
 * @param req - The Next.js request object
 * @returns Auth result with user info, or null if authentication fails
 *
 * Accepts API key via:
 * - x-api-key header (preferred)
 * - Authorization: Bearer <key> header
 */
export async function validateMcpAuth(req: NextRequest): Promise<McpAuthResult | null> {
  // Try x-api-key header first
  let apiKey = req.headers.get('x-api-key');

  // Fallback to Authorization header
  if (!apiKey) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      apiKey = authHeader.slice(7);
    }
  }

  if (!apiKey) {
    logger.warn({ msg: 'MCP auth failed: No API key provided' });
    return null;
  }

  const valid = await validateApiKey(apiKey);

  if (!valid) {
    logger.warn({ msg: 'MCP auth failed: Invalid API key' });
    return null;
  }

  logger.info({
    msg: 'MCP authentication successful',
    userId: valid.userId,
    permission: valid.permission,
  });

  return {
    userId: valid.userId,
    role: valid.role,
    permission: valid.permission,
  };
}

export function mcpScopesForPermission(permission: ApiKeyPermission): McpScope[] {
  return scopesForPermission(permission);
}
