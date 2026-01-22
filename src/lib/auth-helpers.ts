import { headers } from 'next/headers';
import { validateApiKey } from './api-key';
import { AuthError } from './errors';

export async function getAuthenticatedUser() {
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
