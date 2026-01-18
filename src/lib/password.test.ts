import { describe, it, expect } from 'vitest';
import { hashPassword, comparePassword } from './password';

describe('password', () => {
  it('should hash and compare passwords correctly', async () => {
    const password = 'my-secret-password';
    const hash = await hashPassword(password);

    expect(hash).not.toBe(password);
    expect(hash.length).toBeGreaterThan(10);

    const isMatch = await comparePassword(password, hash);
    expect(isMatch).toBe(true);

    const isNotMatch = await comparePassword('wrong-password', hash);
    expect(isNotMatch).toBe(false);
  });
});
