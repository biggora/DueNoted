import { createHash, randomBytes } from 'crypto';
import type { AuthProviderEntity } from '@/entities/AuthProvider.entity';

export interface ProviderEndpoints {
  authorizationUrl?: string;
  tokenUrl?: string;
  userInfoUrl?: string;
}

const DISCOVERY_TTL_MS = 10 * 60 * 1000;
const DISCOVERY_TIMEOUT_MS = 10_000;

const discoveryCache = new Map<string, { doc: Record<string, unknown>; expiresAt: number }>();

const WELL_KNOWN: Record<string, ProviderEndpoints> = {
  google: {
    authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    userInfoUrl: 'https://www.googleapis.com/oauth2/v2/userinfo',
  },
  github: {
    authorizationUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    userInfoUrl: 'https://api.github.com/user',
  },
};

async function discover(issuerUrl: string): Promise<Record<string, unknown> | null> {
  const url = `${issuerUrl.replace(/\/+$/, '')}/.well-known/openid-configuration`;
  const cached = discoveryCache.get(url);
  if (cached && cached.expiresAt > Date.now()) return cached.doc;

  const res = await fetch(url, { signal: AbortSignal.timeout(DISCOVERY_TIMEOUT_MS) });
  if (!res.ok) return null;
  const doc = (await res.json()) as Record<string, unknown>;
  discoveryCache.set(url, { doc, expiresAt: Date.now() + DISCOVERY_TTL_MS });
  return doc;
}

/**
 * Explicit DB fields win, then OIDC discovery (when issuerUrl is set),
 * then hard-coded google/github defaults.
 */
export async function resolveProviderEndpoints(
  config: AuthProviderEntity
): Promise<ProviderEndpoints> {
  const result: ProviderEndpoints = {
    authorizationUrl: config.authorizationUrl || undefined,
    tokenUrl: config.tokenUrl || undefined,
    userInfoUrl: config.userInfoUrl || undefined,
  };

  if (config.issuerUrl && (!result.authorizationUrl || !result.tokenUrl || !result.userInfoUrl)) {
    try {
      const doc = await discover(config.issuerUrl);
      const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
      result.authorizationUrl ??= str(doc?.authorization_endpoint);
      result.tokenUrl ??= str(doc?.token_endpoint);
      result.userInfoUrl ??= str(doc?.userinfo_endpoint);
    } catch {
      // Discovery unavailable: callers treat missing endpoints as misconfiguration.
    }
  }

  const known = WELL_KNOWN[config.slug];
  if (known) {
    result.authorizationUrl ??= known.authorizationUrl;
    result.tokenUrl ??= known.tokenUrl;
    result.userInfoUrl ??= known.userInfoUrl;
  }

  return result;
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

export function createState(): string {
  return randomBytes(32).toString('base64url');
}
