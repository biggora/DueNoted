import { SignJWT, jwtVerify, decodeProtectedHeader } from 'jose';
import { randomUUID } from 'crypto';

// JWT Configuration
const getJWTSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    // During build time, provide a fallback that will never be used
    // At runtime, JWT_SECRET must be set
    if (
      process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PHASE === 'phase-production-build'
    ) {
      return 'build-time-fallback-do-not-use-in-production';
    }
    throw new Error('JWT_SECRET environment variable is required at runtime');
  }
  return secret;
};

const JWT_SECRET = getJWTSecret();
const JWT_ISSUER = process.env.JWT_ISSUER || 'duenoted';
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || 'duenoted-api';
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
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256', typ: JWT_TYPE })
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setSubject(payload.userId)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(expiresIn);
}

/**
 * Signs a JWT Access Token
 */
export async function signAccessToken(payload: UserPayload): Promise<string> {
  const secret = new TextEncoder().encode(JWT_SECRET);
  const jwt = createBaseJWT(payload, ACCESS_TOKEN_EXPIRES);
  return await jwt.sign(secret);
}

/**
 * Signs a JWT Refresh Token
 */
export async function signRefreshToken(
  payload: UserPayload,
  expiresIn: string | number = REFRESH_TOKEN_EXPIRES
): Promise<string> {
  const secret = new TextEncoder().encode(JWT_SECRET);
  const jwt = createBaseJWT(payload, String(expiresIn));
  return await jwt.sign(secret);
}

/**
 * Verifies and decodes a JWT token with backward-compatible validation
 * - New tokens (with iss, aud, sub, jti, typ claims) get strict validation
 * - Old tokens (without these claims) are still accepted for backward compatibility
 * - All tokens must use HS256 algorithm
 */
export async function verifyToken(token: string): Promise<UserPayload | null> {
  const secret = new TextEncoder().encode(JWT_SECRET);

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
      // Strict validation for new tokens
      const { payload } = await jwtVerify(token, secret, {
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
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
    const { payload } = await jwtVerify(token, secret, {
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
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET), {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: SUPPORTED_ALGORITHMS,
    });
    return typeof payload.jti === 'string' ? payload.jti : null;
  } catch {
    // Try without iss/aud validation for old tokens
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET), {
        algorithms: SUPPORTED_ALGORITHMS,
      });
      return typeof payload.jti === 'string' ? payload.jti : null;
    } catch {
      return null;
    }
  }
}
