import { headers } from 'next/headers';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { validateApiKey } from './api-key';
import { hasScope, type ApiScope } from './api-scopes';
import { AuthError, ForbiddenError } from './errors';

type AuthenticatedUser = {
  id: string;
  role: string;
  permission?: ApiKeyPermission;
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
  requiredScope: ApiScope
): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();

  if (!user.permission) {
    return user;
  }

  if (!hasScope(user.permission, requiredScope)) {
    throw new ForbiddenError(`missing scope: ${requiredScope}`);
  }

  return user;
}
