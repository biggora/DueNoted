import { describe, it, expect, vi, beforeEach, afterEach, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';
import { cookies } from 'next/headers';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import { hashToken } from '@/lib/token';

vi.mock('@/lib/db');
vi.mock('@/lib/jwt');
vi.mock('@/lib/token');
vi.mock('@/lib/audit-logger');
vi.mock('next/headers');

const STATE = 'state-value-0123456789012345678901234567890123';
const VERIFIER = 'verifier-value';

function stateCookie(over: Record<string, unknown> = {}) {
  return Buffer.from(
    JSON.stringify({ state: STATE, verifier: VERIFIER, provider: 'authentik', ...over })
  ).toString('base64url');
}

describe('GET /api/auth/[provider]/callback', () => {
  const store = { get: vi.fn(), set: vi.fn(), delete: vi.fn() };
  const user = { id: 'u1', email: 'a@example.com', role: 'user', avatarUrl: 'x' };
  const mockEM: Record<string, Mock> = {
    findOne: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
  };
  const fetchMock = vi.fn();

  const call = (query: string) =>
    GET(new Request(`http://internal/api/auth/authentik/callback?${query}`), {
      params: Promise.resolve({ provider: 'authentik' }),
    });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('APP_URL', 'https://app.example.com');
    vi.stubGlobal('fetch', fetchMock);
    (getEM as Mock).mockResolvedValue(mockEM);
    (cookies as unknown as Mock).mockResolvedValue(store);
    (signAccessToken as Mock).mockResolvedValue('access');
    (signRefreshToken as Mock).mockResolvedValue('refresh');
    (hashToken as Mock).mockReturnValue('hash');
    mockEM.create.mockReturnValue({});
    mockEM.persist.mockReturnValue(mockEM);
    store.get.mockReturnValue({ value: stateCookie() });
    mockEM.findOne.mockImplementation(async (entity: { name: string }) => {
      if (entity.name === 'AuthProviderEntity') {
        return {
          slug: 'authentik',
          clientId: 'abc',
          clientSecret: 'shh',
          tokenUrl: 'https://auth.example.com/token/',
          userInfoUrl: 'https://auth.example.com/userinfo/',
        };
      }
      if (entity.name === 'UserIdentityEntity') return { user };
      return null;
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const location = (res: Response) => res.headers.get('location');

  it('rejects when the state cookie is missing', async () => {
    store.get.mockReturnValue(undefined);
    const res = await call(`code=c&state=${STATE}`);
    expect(location(res)).toBe('https://app.example.com/login?error=InvalidState');
    expect(store.delete).toHaveBeenCalledWith({ name: 'oauth_state', path: '/api/auth' });
  });

  it('rejects an unparsable state cookie', async () => {
    store.get.mockReturnValue({ value: '%%%not-json' });
    const res = await call(`code=c&state=${STATE}`);
    expect(location(res)).toBe('https://app.example.com/login?error=InvalidState');
  });

  it('rejects a mismatched state', async () => {
    const res = await call('code=c&state=wrong');
    expect(location(res)).toBe('https://app.example.com/login?error=InvalidState');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a state cookie issued for another provider', async () => {
    store.get.mockReturnValue({ value: stateCookie({ provider: 'google' }) });
    const res = await call(`code=c&state=${STATE}`);
    expect(location(res)).toBe('https://app.example.com/login?error=InvalidState');
  });

  it('sends code_verifier on the happy path and logs in', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'at' }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ sub: 's1', email: 'a@example.com', name: 'A' }),
      });

    const res = await call(`code=c&state=${STATE}`);

    expect(location(res)).toBe('https://app.example.com/');
    const body = fetchMock.mock.calls[0][1].body as URLSearchParams;
    expect(body.get('code_verifier')).toBe(VERIFIER);
    expect(body.get('redirect_uri')).toBe('https://app.example.com/api/auth/authentik/callback');
    expect(store.set).toHaveBeenCalledWith('token', 'access', expect.any(Object));
  });

  it('fails the exchange when the token response is not ok', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    const res = await call(`code=c&state=${STATE}`);
    expect(location(res)).toBe('https://app.example.com/login?error=OAuthExchangeFailed');
  });

  it('refuses an unverified email', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'at' }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ sub: 's1', email: 'a@example.com', email_verified: false }),
      });
    const res = await call(`code=c&state=${STATE}`);
    expect(location(res)).toBe('https://app.example.com/login?error=EmailNotVerified');
  });
});
