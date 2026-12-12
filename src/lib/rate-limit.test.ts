import { afterEach, describe, expect, it } from 'vitest';
import { getApiKeyBucketId, getRateLimitFromEnv } from '@/lib/rate-limit';

describe('getRateLimitFromEnv', () => {
  const NAME = 'TEST_RATE_LIMIT_VALUE';

  afterEach(() => {
    delete process.env[NAME];
  });

  it('returns the fallback when unset', () => {
    expect(getRateLimitFromEnv(NAME, 42)).toBe(42);
  });

  it.each(['', '   ', 'abc', '0', '-5'])('returns the fallback for %j', (value) => {
    process.env[NAME] = value;
    expect(getRateLimitFromEnv(NAME, 42)).toBe(42);
  });

  it('parses a positive value at call time', () => {
    process.env[NAME] = '7';
    expect(getRateLimitFromEnv(NAME, 42)).toBe(7);
    process.env[NAME] = '9';
    expect(getRateLimitFromEnv(NAME, 42)).toBe(9);
  });
});

describe('getApiKeyBucketId', () => {
  it('returns the 7-char prefix only', () => {
    const key = 'sk_' + 'a1b2c3d4'.repeat(6);
    expect(getApiKeyBucketId(key)).toBe('sk_a1b2');
    expect(getApiKeyBucketId(key)).not.toBe(key);
  });

  it('handles short values', () => {
    expect(getApiKeyBucketId('x')).toBe('x');
  });
});
