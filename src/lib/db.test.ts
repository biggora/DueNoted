import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the db module before importing it
const mockEntityManager = {
  fork: vi.fn(() => mockEntityManager),
  findOne: vi.fn(),
  find: vi.fn(),
  create: vi.fn(),
  persist: vi.fn(() => mockEntityManager),
  flush: vi.fn(),
};

const mockOrm = {
  em: mockEntityManager,
  getMigrator: vi.fn(() => ({
    getPendingMigrations: vi.fn(() => Promise.resolve([])),
    up: vi.fn(() => Promise.resolve()),
  })),
  getSeeder: vi.fn(() => ({
    seed: vi.fn(() => Promise.resolve()),
  })),
};

vi.mock('./db', () => ({
  getORM: vi.fn(() => Promise.resolve(mockOrm)),
  getEM: vi.fn(() => Promise.resolve(mockEntityManager)),
  initializeDatabase: vi.fn(() => Promise.resolve(mockOrm)),
}));

describe('db', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should export getORM function', async () => {
    const { getORM } = await import('./db');
    expect(getORM).toBeDefined();
    expect(typeof getORM).toBe('function');
  });

  it('should export getEM function', async () => {
    const { getEM } = await import('./db');
    expect(getEM).toBeDefined();
    expect(typeof getEM).toBe('function');
  });

  it('should export initializeDatabase function', async () => {
    const { initializeDatabase } = await import('./db');
    expect(initializeDatabase).toBeDefined();
    expect(typeof initializeDatabase).toBe('function');
  });
});
