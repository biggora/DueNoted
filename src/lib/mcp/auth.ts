/**
 * MCP Authentication Module
 * Handles API Key validation for MCP server requests
 */

import type { NextRequest } from 'next/server';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { logger } from '@/lib/logger';

export type McpScope =
  | 'subscriptions:read'
  | 'subscriptions:create'
  | 'subscriptions:update'
  | 'subscriptions:delete';

const MCP_SCOPES_BY_PERMISSION: Record<ApiKeyPermission, McpScope[]> = {
  [ApiKeyPermission.READ_ONLY]: ['subscriptions:read'],
  [ApiKeyPermission.SYNC]: ['subscriptions:read', 'subscriptions:create'],
  [ApiKeyPermission.FULL_ACCESS]: [
    'subscriptions:read',
    'subscriptions:create',
    'subscriptions:update',
    'subscriptions:delete',
  ],
};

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

/**
 * Check if the authenticated user has permission for write operations
 *
 * @param auth - The auth result from validateMcpAuth
 * @returns true if user can write (create/update/delete)
 */
export function canWrite(auth: McpAuthResult): boolean {
  return auth.permission === ApiKeyPermission.FULL_ACCESS;
}

/**
 * Check if the authenticated user has permission for read operations
 *
 * @param auth - The auth result from validateMcpAuth
 * @returns true if user can read
 */
export function canRead(auth: McpAuthResult): boolean {
  return (
    auth.permission === ApiKeyPermission.READ_ONLY ||
    auth.permission === ApiKeyPermission.SYNC ||
    auth.permission === ApiKeyPermission.FULL_ACCESS
  );
}

export function mcpScopesForPermission(permission: ApiKeyPermission): McpScope[] {
  return MCP_SCOPES_BY_PERMISSION[permission];
}

export function hasMcpScope(auth: McpAuthResult, scope: McpScope): boolean {
  return mcpScopesForPermission(auth.permission).includes(scope);
}
