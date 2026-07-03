import { SignJWT, jwtVerify, decodeProtectedHeader } from 'jose';
import { randomUUID } from 'crypto';

// JWT Configuration
const TEST_JWT_SECRET = 'test-secret-at-least-32-characters-long-for-hs256';

/**
 * Resolves the JWT secret. In test mode a fixed secret is allowed so the suite
 * can run without configuration. Outside tests the secret must be provided via
 * JWT_SECRET and be at least 32 characters long, otherwise we fail fast.
 */
function resolveJWTSecret(): string {
  if (process.env.NODE_ENV === 'test') {
    return process.env.JWT_SECRET || TEST_JWT_SECRET;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'JWT_SECRET environment variable is required and must be at least 32 characters long.'
    );
  }
  return secret;
}

const JWT_SECRET = resolveJWTSecret();

const getJWTConfig = () => ({
  secret: new TextEncoder().encode(JWT_SECRET),
  issuer: process.env.JWT_ISSUER || 'duenoted',
  audience: process.env.JWT_AUDIENCE || 'duenoted-api',
});

const ACCESS_TOKEN_EXPIRES = '15m';
const REFRESH_TOKEN_EXPIRES = '7d';

// JWT Header Type
const JWT_TYPE = 'JWT';

// Supported algorithms - only HS256 allowed
const SUPPORTED_ALGORITHMS = ['HS256'];

export interface UserPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
}

/**
 * Generates a unique JWT ID for token tracking
 */
function generateJti(): string {
  return randomUUID();
}

/**
 * Creates a base JWT with common claims
 */
function createBaseJWT(payload: UserPayload, expiresIn: string) {
  const jti = generateJti();
  const config = getJWTConfig();
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256', typ: JWT_TYPE })
    .setIssuer(config.issuer)
    .setAudience(config.audience)
    .setSubject(payload.userId)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(expiresIn);
}

/**
 * Signs a JWT Access Token
 */
export async function signAccessToken(payload: UserPayload): Promise<string> {
  const config = getJWTConfig();
  const jwt = createBaseJWT(payload, ACCESS_TOKEN_EXPIRES);
  return await jwt.sign(config.secret);
}

/**
 * Signs a JWT Refresh Token
 */
export async function signRefreshToken(
  payload: UserPayload,
  expiresIn: string | number = REFRESH_TOKEN_EXPIRES
): Promise<string> {
  const config = getJWTConfig();
  const jwt = createBaseJWT(payload, String(expiresIn));
  return await jwt.sign(config.secret);
}

/**
 * Verifies and decodes a JWT token with backward-compatible validation
 * - New tokens (with iss, aud, sub, jti, typ claims) get strict validation
 * - Old tokens (without these claims) are still accepted for backward compatibility
 * - All tokens must use HS256 algorithm
 */
export async function verifyToken(token: string): Promise<UserPayload | null> {
  try {
    // First decode the header to check if this is a new token
    const protectedHeader = decodeProtectedHeader(token);

    // Check algorithm first - always enforce HS256
    if (protectedHeader.alg !== 'HS256') {
      return null;
    }

    // Check if this is a new token (has typ header)
    const isNewToken = protectedHeader.typ === JWT_TYPE;

    if (isNewToken) {
      const config = getJWTConfig();
      // Strict validation for new tokens
      const { payload } = await jwtVerify(token, config.secret, {
        issuer: config.issuer,
        audience: config.audience,
        algorithms: SUPPORTED_ALGORITHMS,
      });

      // Verify all new claims are present
      if (
        typeof payload.sub !== 'string' ||
        typeof payload.jti !== 'string' ||
        typeof payload.iss !== 'string' ||
        typeof payload.aud !== 'string'
      ) {
        return null;
      }

      // Validate payload structure
      if (
        typeof payload.userId === 'string' &&
        typeof payload.email === 'string' &&
        (payload.role === 'user' || payload.role === 'admin')
      ) {
        return {
          userId: payload.userId,
          email: payload.email,
          role: payload.role as 'user' | 'admin',
        };
      }
      return null;
    }

    // Lenient validation for old tokens (backward compatibility)
    const config = getJWTConfig();
    const { payload } = await jwtVerify(token, config.secret, {
      algorithms: SUPPORTED_ALGORITHMS,
    });

    if (
      typeof payload.userId === 'string' &&
      typeof payload.email === 'string' &&
      (payload.role === 'user' || payload.role === 'admin')
    ) {
      return {
        userId: payload.userId,
        email: payload.email,
        role: payload.role as 'user' | 'admin',
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Extracts the JTI (JWT ID) from a token without full verification
 * Useful for token revocation lookups
 * Returns null for old tokens that don't have JTI
 */
export async function extractJti(token: string): Promise<string | null> {
  const config = getJWTConfig();
  try {
    const { payload } = await jwtVerify(token, config.secret, {
      issuer: config.issuer,
      audience: config.audience,
      algorithms: SUPPORTED_ALGORITHMS,
    });
    return typeof payload.jti === 'string' ? payload.jti : null;
  } catch {
    // Try without iss/aud validation for old tokens
    try {
      const { payload } = await jwtVerify(token, config.secret, {
        algorithms: SUPPORTED_ALGORITHMS,
      });
      return typeof payload.jti === 'string' ? payload.jti : null;
    } catch {
      return null;
    }
  }
}
