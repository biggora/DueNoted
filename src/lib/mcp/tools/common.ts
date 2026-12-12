import type { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { hasScope, type ApiScope } from '@/lib/api-scopes';
import { ZodError } from 'zod';
import { AppError, ForbiddenError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';

export interface McpContext {
  userId: string;
  role: string;
  permission?: ApiKeyPermission | string;
}

interface McpExtraLike {
  authInfo?: { extra?: Partial<McpContext> };
}

export function getMcpContext(extra: unknown): McpContext {
  const source = (extra as McpExtraLike | undefined)?.authInfo?.extra;

  if (!source?.userId) {
    throw new ValidationError('User context not found');
  }

  return {
    userId: source.userId,
    role: source.role ?? 'user',
    permission: source.permission,
  };
}

/**
 * Resolve the caller context and require every listed scope.
 * Throws ForbiddenError('missing scope: <scope>'), which the SDK returns as an isError tool result.
 */
export function requireMcpScope(extra: unknown, ...scopes: ApiScope[]): McpContext {
  const context = getMcpContext(extra);

  for (const scope of scopes) {
    if (!hasScope(context.permission as ApiKeyPermission, scope)) {
      throw new ForbiddenError(`missing scope: ${scope}`);
    }
  }

  return context;
}

export function createStructuredToolResult<T>(structuredContent: T) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(structuredContent, null, 2),
      },
    ],
    structuredContent,
  };
}

export function createToolAnnotations(options: {
  readOnly: boolean;
  destructive?: boolean;
  idempotent?: boolean;
  openWorld?: boolean;
}) {
  const { readOnly, destructive = !readOnly, idempotent = readOnly, openWorld = false } = options;

  return {
    readOnlyHint: readOnly,
    destructiveHint: destructive,
    idempotentHint: idempotent,
    openWorldHint: openWorld,
  };
}

/**
 * Wrap a tool handler so only safe errors reach the agent: AppError and ZodError pass through
 * unchanged; anything else (ORM/driver errors) is logged and replaced by a generic message.
 */
export function withToolErrors<A extends unknown[], R>(
  name: string,
  handler: (...args: A) => Promise<R>
): (...args: A) => Promise<R> {
  return async (...args: A) => {
    try {
      return await handler(...args);
    } catch (error: unknown) {
      if (error instanceof AppError || error instanceof ZodError) {
        throw error;
      }

      logger.error({
        msg: 'MCP tool error',
        tool: name,
        error: error instanceof Error ? (error.stack ?? error.message) : String(error),
      });
      throw new AppError(500, 'Internal error');
    }
  };
}
