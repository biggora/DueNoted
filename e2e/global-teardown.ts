import { type FullConfig } from '@playwright/test';
import fs from 'fs';

async function globalTeardown(_config: FullConfig) {
  const dbName = './data/noteme_test.db';
  console.log('Tearing down test database:', dbName);

  if (fs.existsSync(dbName)) {
    try {
      // Small delay to allow server to release file handles
      await new Promise((resolve) => setTimeout(resolve, 1000));
      fs.unlinkSync(dbName);
      console.log('Test database removed successfully.');
    } catch (error: unknown) {
      const err = error as { code?: string };
      if (err.code === 'EBUSY') {
        console.warn(`Test database is busy, skipping removal: ${dbName}`);
      } else {
        console.error(`Failed to remove test database at ${dbName}:`, error);
      }
    }
  }

  // Also clean up any journal/wal files if sqlite created them
  const shm = `${dbName}-shm`;
  const wal = `${dbName}-wal`;
  if (fs.existsSync(shm)) fs.unlinkSync(shm);
  if (fs.existsSync(wal)) fs.unlinkSync(wal);
}

export default globalTeardown;
