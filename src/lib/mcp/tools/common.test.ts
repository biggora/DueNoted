import { describe, it, expect } from 'vitest';
import { requireMcpScope } from '@/lib/mcp/tools/common';

describe('requireMcpScope', () => {
  it('denies access when the caller has a userId but no permission', () => {
    const extra = { authInfo: { extra: { userId: 'user-123', role: 'user' } } };

    expect(() => requireMcpScope(extra, 'subscriptions:read')).toThrow(
      'missing scope: subscriptions:read'
    );
  });
});
