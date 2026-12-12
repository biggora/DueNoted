import { describe, it, expect, vi, beforeEach, afterEach, Mock } from 'vitest';
import { GET } from './route';
import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';

vi.mock('@/lib/db');

describe('GET /api/auth/[provider]', () => {
  const mockEM = { findOne: vi.fn() };
  const call = (slug: string) =>
    GET(new Request(`http://internal/api/auth/${slug}`), {
      params: Promise.resolve({ provider: slug }),
    });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('APP_URL', 'https://app.example.com');
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const config = (slug: string) => ({
    slug,
    clientId: 'abc',
    scopes: 'openid profile email',
    authorizationUrl: 'https://auth.example.com/application/o/authorize/',
  });

  it('redirects with state, PKCE challenge and APP_URL based redirect_uri', async () => {
    mockEM.findOne.mockResolvedValue(config('authentik'));
    const res = (await call('authentik')) as NextResponse;

    expect(res.status).toBe(307);
    const location = new URL(res.headers.get('location')!);
    expect(location.origin + location.pathname).toBe(
      'https://auth.example.com/application/o/authorize/'
    );
    expect(location.searchParams.get('redirect_uri')).toBe(
      'https://app.example.com/api/auth/authentik/callback'
    );
    expect(location.searchParams.get('state')).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(location.searchParams.get('code_challenge')).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');

    const cookie = res.cookies.get('oauth_state')!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.secure).toBe(true);
    expect(cookie.path).toBe('/api/auth');
    expect(cookie.maxAge).toBe(600);
    const stored = JSON.parse(Buffer.from(cookie.value, 'base64url').toString('utf8'));
    expect(stored.state).toBe(location.searchParams.get('state'));
    expect(stored.provider).toBe('authentik');
    expect(stored.verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('skips PKCE for github but keeps state', async () => {
    mockEM.findOne.mockResolvedValue(config('github'));
    const res = await call('github');
    const location = new URL(res.headers.get('location')!);
    expect(location.searchParams.get('state')).toBeTruthy();
    expect(location.searchParams.has('code_challenge')).toBe(false);
  });

  it('redirects to login when provider is missing', async () => {
    mockEM.findOne.mockResolvedValue(null);
    const res = await call('nope');
    expect(res.headers.get('location')).toBe(
      'https://app.example.com/login?error=ProviderNotFoundOrDisabled'
    );
  });
});
