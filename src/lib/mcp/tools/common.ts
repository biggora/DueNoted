import type { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { ValidationError } from '@/lib/errors';

export interface McpContext {
  userId: string;
  role: string;
  permission: ApiKeyPermission | string;
}

interface McpExtraLike {
  authInfo?: Partial<McpContext>;
  userContext?: Partial<McpContext>;
  userId?: string;
  role?: string;
  permission?: string;
}

export function getMcpContext(extra: unknown): McpContext {
  const candidate = (extra ?? {}) as McpExtraLike;
  const source = candidate.authInfo ?? candidate.userContext ?? candidate;

  if (!source.userId) {
    throw new ValidationError('User context not found');
  }

  return {
    userId: source.userId,
    role: source.role ?? 'user',
    permission: source.permission ?? 'sync',
  };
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
