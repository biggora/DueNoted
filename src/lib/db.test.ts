import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.unmock('./db');
import * as db from './db';
import { MikroORM } from '@mikro-orm/sqlite';

vi.mock('@mikro-orm/sqlite', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@mikro-orm/sqlite')>();
  const MockedMikroORM = {
    init: vi.fn(() =>
      Promise.resolve({
        em: {
          fork: vi.fn(() => ({})),
        },
      })
    ),
  };
  return {
    ...actual,
    MikroORM: MockedMikroORM as unknown as typeof actual.MikroORM,
  };
});

describe('db', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).orm = undefined;
  });

  it('should call MikroORM.init', async () => {
    const originalEnv = process.env.NODE_ENV;
    vi.stubEnv('NODE_ENV', 'development');

    await db.getORM();

    expect(MikroORM.init).toHaveBeenCalled();

    vi.stubEnv('NODE_ENV', originalEnv || 'test');
  });

  it('should return a forked EntityManager', async () => {
    const em = await db.getEM();
    expect(em).toBeDefined();
  });
});
