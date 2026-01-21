import { SignJWT, jwtVerify } from 'jose';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required');
}
const ACCESS_TOKEN_EXPIRES = '15m';
const REFRESH_TOKEN_EXPIRES = '7d';

export interface UserPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
}

/**
 * Signs a JWT Access Token
 */
export async function signAccessToken(payload: UserPayload): Promise<string> {
  const secret = new TextEncoder().encode(JWT_SECRET);
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRES)
    .sign(secret);
}

/**
 * Signs a JWT Refresh Token
 */
export async function signRefreshToken(
  payload: UserPayload,
  expiresIn: string | number = REFRESH_TOKEN_EXPIRES
): Promise<string> {
  const secret = new TextEncoder().encode(JWT_SECRET);
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
}

/**
 * Verifies and decodes a JWT token
 */
export async function verifyToken(token: string): Promise<UserPayload | null> {
  try {
    const secret = new TextEncoder().encode(JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);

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
  } catch {
    return null;
  }
}
