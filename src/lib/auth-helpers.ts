import { headers } from 'next/headers';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { validateApiKey } from './api-key';
import { AuthError, ForbiddenError } from './errors';

type AuthenticatedUser = {
  id: string;
  role: string;
  permission?: ApiKeyPermission;
};

export type SubscriptionScope =
  | 'subscriptions:read'
  | 'subscriptions:create'
  | 'subscriptions:update'
  | 'subscriptions:delete';

const SUBSCRIPTION_SCOPES_BY_PERMISSION: Record<ApiKeyPermission, SubscriptionScope[]> = {
  [ApiKeyPermission.READ_ONLY]: ['subscriptions:read'],
  [ApiKeyPermission.SYNC]: ['subscriptions:read', 'subscriptions:create'],
  [ApiKeyPermission.FULL_ACCESS]: [
    'subscriptions:read',
    'subscriptions:create',
    'subscriptions:update',
    'subscriptions:delete',
  ],
};

export async function getAuthenticatedUser(): Promise<AuthenticatedUser> {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (userId) {
    return { id: userId, role: headersList.get('x-user-role') || 'user' };
  }

  const apiKey = headersList.get('x-api-key');
  if (apiKey) {
    const valid = await validateApiKey(apiKey);
    if (valid) {
      return { id: valid.userId, role: valid.role, permission: valid.permission };
    }
  }

  throw new AuthError();
}

export async function getAuthenticatedUserWithScope(
  requiredScope: SubscriptionScope
): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();

  if (!user.permission) {
    return user;
  }

  const scopes = SUBSCRIPTION_SCOPES_BY_PERMISSION[user.permission];
  if (!scopes.includes(requiredScope)) {
    throw new ForbiddenError(`missing scope: ${requiredScope}`);
  }

  return user;
}
