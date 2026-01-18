import { type FullConfig } from '@playwright/test';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

async function globalSetup(_config: FullConfig) {
  const dbName = './data/noteme_test.db';
  process.env.DB_NAME = dbName;

  console.log('Setting up test database:', dbName);

  // Ensure data directory exists
  const dataDir = path.dirname(path.resolve(dbName));
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Remove existing test DB if any
  if (fs.existsSync(dbName)) {
    fs.unlinkSync(dbName);
  }

  try {
    // We use schema:create --run instead of migration:up for E2E tests
    // to ensure the schema always matches the entities perfectly.
    console.log('Creating schema for test database...');
    execSync('npx mikro-orm schema:create --run', {
      env: { ...process.env, DB_NAME: dbName },
      stdio: 'inherit',
    });

    console.log('Seeding test database...');
    execSync('npx mikro-orm seeder:run', {
      env: { ...process.env, DB_NAME: dbName },
      stdio: 'inherit',
    });
  } catch (error) {
    console.error('Failed to setup test database:', error);
    throw error;
  }
}

export default globalSetup;
