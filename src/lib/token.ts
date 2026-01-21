import { randomBytes, createHash } from 'crypto';

const RESET_TOKEN_EXPIRES_HOURS = 1;

/**
 * Hashes a token using SHA256
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Generates a secure random reset token
 * Returns both the plain token (to send to user) and hashed version (to store)
 */
export function generateResetToken(): { token: string; hashedToken: string; expiresAt: Date } {
  const token = randomBytes(32).toString('hex');
  const hashedToken = hashToken(token);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRES_HOURS * 60 * 60 * 1000);

  return { token, hashedToken, expiresAt };
}

/**
 * Hashes a reset token for comparison
 */
export function hashResetToken(token: string): string {
  return hashToken(token);
}
