import { describe, it, expect, vi, beforeEach } from 'vitest';
import { headers } from 'next/headers';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { getAuthenticatedUserWithScope } from './auth-helpers';
import { validateApiKey } from './api-key';
import { AuthError, ForbiddenError } from './errors';

vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

vi.mock('./api-key', () => ({
  validateApiKey: vi.fn(),
}));

function setHeaders(init: Record<string, string>) {
  vi.mocked(headers).mockResolvedValue(new Headers(init) as Awaited<ReturnType<typeof headers>>);
}

function setApiKey(permission: ApiKeyPermission) {
  setHeaders({ 'x-api-key': 'key' });
  vi.mocked(validateApiKey).mockResolvedValue({ userId: 'u1', role: 'user', permission });
}

describe('getAuthenticatedUserWithScope', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes JWT users for any scope', async () => {
    setHeaders({ 'x-user-id': 'u1', 'x-user-role': 'user' });
    await expect(getAuthenticatedUserWithScope('import:delete')).resolves.toEqual({
      id: 'u1',
      role: 'user',
    });
  });

  it('rejects read-only key for reminders:create', async () => {
    setApiKey(ApiKeyPermission.READ_ONLY);
    const promise = getAuthenticatedUserWithScope('reminders:create');
    await expect(promise).rejects.toBeInstanceOf(ForbiddenError);
    await expect(promise).rejects.toThrow('missing scope: reminders:create');
  });

  it('allows sync key for documents:create', async () => {
    setApiKey(ApiKeyPermission.SYNC);
    await expect(getAuthenticatedUserWithScope('documents:create')).resolves.toMatchObject({
      id: 'u1',
      permission: ApiKeyPermission.SYNC,
    });
  });

  it('rejects sync key for import:create', async () => {
    setApiKey(ApiKeyPermission.SYNC);
    await expect(getAuthenticatedUserWithScope('import:create')).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });

  it('allows full-access key for import:create', async () => {
    setApiKey(ApiKeyPermission.FULL_ACCESS);
    await expect(getAuthenticatedUserWithScope('import:create')).resolves.toMatchObject({
      id: 'u1',
    });
  });

  it('throws AuthError without credentials', async () => {
    setHeaders({});
    await expect(getAuthenticatedUserWithScope('stats:read')).rejects.toBeInstanceOf(AuthError);
  });
});
