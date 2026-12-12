import { describe, it, expect, afterEach, vi } from 'vitest';
import { createHash } from 'crypto';
import type { AuthProviderEntity } from '@/entities/AuthProvider.entity';
import { createPkcePair, createState, resolveProviderEndpoints } from './oidc';

const discoveryDoc = {
  authorization_endpoint: 'https://auth.example.com/application/o/authorize/',
  token_endpoint: 'https://auth.example.com/application/o/token/',
  userinfo_endpoint: 'https://auth.example.com/application/o/userinfo/',
};

function provider(overrides: Partial<AuthProviderEntity>): AuthProviderEntity {
  return { slug: 'custom', ...overrides } as AuthProviderEntity;
}

function mockDiscovery() {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => discoveryDoc });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('resolveProviderEndpoints', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('discovers endpoints from issuerUrl (trailing slash trimmed)', async () => {
    const fetchMock = mockDiscovery();
    const result = await resolveProviderEndpoints(
      provider({ issuerUrl: 'https://auth.example.com/application/o/app-a/' })
    );
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://auth.example.com/application/o/app-a/.well-known/openid-configuration'
    );
    expect(result).toEqual({
      authorizationUrl: discoveryDoc.authorization_endpoint,
      tokenUrl: discoveryDoc.token_endpoint,
      userInfoUrl: discoveryDoc.userinfo_endpoint,
    });
  });

  it('explicit fields win over discovery', async () => {
    mockDiscovery();
    const result = await resolveProviderEndpoints(
      provider({
        issuerUrl: 'https://auth.example.com/application/o/app-b/',
        tokenUrl: 'https://custom.example.com/token',
      })
    );
    expect(result.tokenUrl).toBe('https://custom.example.com/token');
    expect(result.authorizationUrl).toBe(discoveryDoc.authorization_endpoint);
  });

  it('does not fetch when all endpoints are explicit', async () => {
    const fetchMock = mockDiscovery();
    await resolveProviderEndpoints(
      provider({
        issuerUrl: 'https://auth.example.com/application/o/app-c/',
        authorizationUrl: 'a',
        tokenUrl: 't',
        userInfoUrl: 'u',
      })
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('caches discovery documents', async () => {
    const fetchMock = mockDiscovery();
    const cfg = provider({ issuerUrl: 'https://auth.example.com/application/o/app-d/' });
    await resolveProviderEndpoints(cfg);
    await resolveProviderEndpoints(cfg);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns no endpoints when discovery fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    const result = await resolveProviderEndpoints(
      provider({ issuerUrl: 'https://auth.example.com/application/o/app-e/' })
    );
    expect(result.authorizationUrl).toBeUndefined();
  });

  it('keeps google and github fallbacks', async () => {
    expect((await resolveProviderEndpoints(provider({ slug: 'google' }))).tokenUrl).toBe(
      'https://oauth2.googleapis.com/token'
    );
    expect((await resolveProviderEndpoints(provider({ slug: 'github' }))).authorizationUrl).toBe(
      'https://github.com/login/oauth/authorize'
    );
  });
});

describe('PKCE and state', () => {
  it('computes S256 challenge matching the RFC 7636 vector', () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    expect(createHash('sha256').update(verifier).digest('base64url')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
    );
  });

  it('createPkcePair yields a consistent verifier/challenge pair', () => {
    const { verifier, challenge } = createPkcePair();
    expect(verifier).toHaveLength(43);
    expect(challenge).toBe(createHash('sha256').update(verifier).digest('base64url'));
  });

  it('createState is random 43-char base64url', () => {
    const s = createState();
    expect(s).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(createState()).not.toBe(s);
  });
});
