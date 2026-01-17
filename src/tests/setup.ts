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

// Mock JWT library
vi.mock('@/lib/jwt', () => ({
  signAccessToken: vi.fn(() => 'mock-access-token'),
  signRefreshToken: vi.fn(() => 'mock-refresh-token'),
  verifyAccessToken: vi.fn(),
}));

// Mock billing library
vi.mock('@/lib/billing', () => ({
  calculateNextBillingDate: vi.fn(() => new Date('2026-02-17T00:00:00Z')),
}));
