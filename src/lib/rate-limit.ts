import type { NextRequest } from 'next/server';

const WINDOW_MS = 60 * 1000; // 1 minute
const PRUNE_THRESHOLD = 10_000;

const rateLimitMap = new Map<string, { count: number; startTime: number }>();

/**
 * Fixed-window counter. Returns true when the caller is OVER the limit.
 */
export function checkRateLimit(key: string, limit: number = 60): boolean {
  const now = Date.now();

  if (rateLimitMap.size > PRUNE_THRESHOLD) {
    for (const [k, v] of rateLimitMap) {
      if (now - v.startTime > WINDOW_MS) rateLimitMap.delete(k);
    }
  }

  const record = rateLimitMap.get(key) || { count: 0, startTime: now };

  if (now - record.startTime > WINDOW_MS) {
    record.count = 1;
    record.startTime = now;
  } else {
    record.count += 1;
  }

  rateLimitMap.set(key, record);
  return record.count > limit;
}

export function resetRateLimitMap() {
  rateLimitMap.clear();
}

export function getClientIp(request: Request | NextRequest): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (request as any).ip || request.headers.get('x-forwarded-for') || '127.0.0.1';
}

/**
 * Reads a positive numeric limit from the environment at call time.
 * Missing, blank, NaN or <= 0 values return the fallback.
 */
export function getRateLimitFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]?.trim());
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * Bucket id for an API key: its 7-char prefix (same prefix validateApiKey uses
 * for its DB lookup). Never use the full key for keys, logs or audit metadata.
 */
export function getApiKeyBucketId(apiKey: string): string {
  return apiKey.substring(0, 7);
}
