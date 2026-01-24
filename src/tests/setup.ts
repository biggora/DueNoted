import { vi } from 'vitest';

// Mock next/headers
vi.mock('next/headers', () => ({
  cookies: vi.fn(() => ({
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  })),
  headers: vi.fn(() => ({
    get: vi.fn(),
  })),
}));

// Mock database connection
vi.mock('@/lib/db', () => ({
  getORM: vi.fn(),
  getEM: vi.fn(),
}));

// Mock JWT library - but exclude mocking in the jwt.test.ts file
vi.mock('@/lib/jwt', async () => {
  const actual = await vi.importActual<typeof import('@/lib/jwt')>('@/lib/jwt');
  return {
    ...actual,
    signAccessToken: vi.fn((args: Parameters<typeof actual.signAccessToken>[0]) =>
      actual.signAccessToken(args)
    ),
    signRefreshToken: vi.fn(
      (
        args: Parameters<typeof actual.signRefreshToken>[0],
        expiresIn?: Parameters<typeof actual.signRefreshToken>[1]
      ) => actual.signRefreshToken(args, expiresIn)
    ),
    verifyToken: vi.fn((args: Parameters<typeof actual.verifyToken>[0]) =>
      actual.verifyToken(args)
    ),
    extractJti: vi.fn((args: Parameters<typeof actual.extractJti>[0]) => actual.extractJti(args)),
  };
});

// Mock billing library
vi.mock('@/lib/billing', () => ({
  calculateNextBillingDate: vi.fn(() => new Date('2026-02-17T00:00:00Z')),
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value.toString();
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
  };
})();

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
});
