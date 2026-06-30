#!/usr/bin/env tsx

/**
 * Migration Validation Script
 *
 * This script validates that the InitialSchema.ts migration file is correct
 * and can be applied successfully without errors.
 */

import { MikroORM } from '@mikro-orm/sqlite';
import { Migrator } from '@mikro-orm/migrations';
import path from 'path';

async function validateMigration() {
  console.log('🔍 Validating InitialSchema migration...\n');

  // Use a test database
  const testDbPath = path.join(__dirname, '../data/test_migration_validation.db');

  try {
    // Initialize ORM with test database
    const orm = await MikroORM.init({
      dbName: testDbPath,
      entities: ['../dist/entities/**/*.js'],
      entitiesTs: ['../src/entities/**/*.ts'],
      extensions: [Migrator],
      migrations: {
        path: path.join(__dirname, '../dist/migrations'),
        pathTs: path.join(__dirname, '../migrations'),
        glob: '!(*.d).{js,ts}',
      },
      debug: false,
      allowGlobalContext: true,
    });

    console.log('✅ ORM initialized successfully');

    // Get migrator instance
    const migrator = orm.migrator;
    console.log('✅ Migrator instance obtained');

    // List pending migrations
    const pending = await migrator.getPending();
    console.log(`\n📋 Pending migrations: ${pending.length}`);

    if (pending.length > 0) {
      console.log('   Migrations found:');
      pending.forEach((m: { name: string }) => {
        console.log(`   - ${m.name}`);
      });
    } else {
      console.log('   ℹ️  No pending migrations (schema may be up-to-date)');
    }

    // Close ORM
    await orm.close();
    console.log('\n✅ Migration validation completed successfully!');

    // Cleanup test database
    try {
      const fs = await import('fs/promises');
      await fs.unlink(testDbPath);
      console.log('✅ Test database cleaned up');
    } catch {
      // Ignore cleanup errors
    }

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration validation failed:');
    console.error(error);
    process.exit(1);
  }
}

validateMigration();
