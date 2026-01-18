import { describe, it, expect } from 'vitest';
import { generateResetToken, hashResetToken } from './token';

describe('token', () => {
  it('should generate a token and its hash correctly', () => {
    const { token, hashedToken, expiresAt } = generateResetToken();

    expect(token).toBeDefined();
    expect(token.length).toBe(64); // 32 bytes in hex = 64 chars
    expect(hashedToken).toBeDefined();
    expect(hashedToken).toBe(hashResetToken(token));
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('should hash tokens consistently', () => {
    const token = 'test-token';
    const hash1 = hashResetToken(token);
    const hash2 = hashResetToken(token);
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(token);
  });
});
