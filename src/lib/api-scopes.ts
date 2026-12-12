import { ApiKeyPermission } from '@/entities/ApiKey.entity';

export const API_RESOURCES = [
  'subscriptions',
  'documents',
  'reminders',
  'categories',
  'document-types',
  'notifications',
  'stats',
  'export',
  'import',
] as const;

export type ApiResource = (typeof API_RESOURCES)[number];
export type ApiAction = 'read' | 'create' | 'update' | 'delete';
export type ApiScope = `${ApiResource}:${ApiAction}`;

const ACTION_ORDER: readonly ApiAction[] = ['read', 'create', 'update', 'delete'];

const ACTIONS_BY_PERMISSION: Record<ApiKeyPermission, readonly ApiAction[]> = {
  [ApiKeyPermission.READ_ONLY]: ['read'],
  [ApiKeyPermission.SYNC]: ['read', 'create'],
  [ApiKeyPermission.FULL_ACCESS]: ['read', 'create', 'update', 'delete'],
};

/** Import is a bulk write, so every import scope is full-access only. */
function isGranted(
  permission: ApiKeyPermission,
  resource: ApiResource,
  action: ApiAction
): boolean {
  if (resource === 'import' && permission !== ApiKeyPermission.FULL_ACCESS) {
    return false;
  }
  return ACTIONS_BY_PERMISSION[permission]?.includes(action) ?? false;
}

/**
 * List every scope granted to a permission, ordered by resource then action.
 */
export function scopesForPermission(permission: ApiKeyPermission): ApiScope[] {
  return API_RESOURCES.flatMap((resource) =>
    ACTION_ORDER.filter((action) => isGranted(permission, resource, action)).map(
      (action): ApiScope => `${resource}:${action}`
    )
  );
}

/**
 * Check whether a permission grants the given scope.
 */
export function hasScope(permission: ApiKeyPermission, scope: ApiScope): boolean {
  return scopesForPermission(permission).includes(scope);
}
