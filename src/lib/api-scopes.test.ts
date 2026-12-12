import { describe, it, expect } from 'vitest';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import {
  API_RESOURCES,
  hasScope,
  scopesForPermission,
  type ApiAction,
  type ApiScope,
} from '@/lib/api-scopes';

const ACTIONS: ApiAction[] = ['read', 'create', 'update', 'delete'];

const ALLOWED: Record<ApiKeyPermission, ApiAction[]> = {
  [ApiKeyPermission.READ_ONLY]: ['read'],
  [ApiKeyPermission.SYNC]: ['read', 'create'],
  [ApiKeyPermission.FULL_ACCESS]: ['read', 'create', 'update', 'delete'],
};

const matrix = Object.values(ApiKeyPermission).flatMap((permission) =>
  API_RESOURCES.flatMap((resource) =>
    ACTIONS.map((action) => {
      const expected =
        resource === 'import'
          ? permission === ApiKeyPermission.FULL_ACCESS
          : ALLOWED[permission].includes(action);
      return [permission, `${resource}:${action}` as ApiScope, expected] as const;
    })
  )
);

describe('api scopes', () => {
  it('covers 3 permissions x 9 resources x 4 actions', () => {
    expect(matrix).toHaveLength(108);
  });

  it.each(matrix)('hasScope(%s, %s) -> %s', (permission, scope, expected) => {
    expect(hasScope(permission, scope)).toBe(expected);
  });

  it('lists read-only scopes in resource order, excluding import', () => {
    expect(scopesForPermission(ApiKeyPermission.READ_ONLY)).toEqual([
      'subscriptions:read',
      'documents:read',
      'reminders:read',
      'categories:read',
      'document-types:read',
      'notifications:read',
      'stats:read',
      'export:read',
    ]);
  });

  it('fails closed for an unknown permission', () => {
    const bogus = 'bogus' as ApiKeyPermission;
    expect(() => hasScope(bogus, 'reminders:read')).not.toThrow();
    expect(hasScope(bogus, 'reminders:read')).toBe(false);
    expect(scopesForPermission(bogus)).toEqual([]);
  });

  it('lists full-access import scopes in action order', () => {
    const imports = scopesForPermission(ApiKeyPermission.FULL_ACCESS).filter((s) =>
      s.startsWith('import:')
    );
    expect(imports).toEqual(['import:read', 'import:create', 'import:update', 'import:delete']);
  });
});
