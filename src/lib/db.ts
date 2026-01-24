import 'reflect-metadata';
import { MikroORM, EntityManager } from '@mikro-orm/core';
import { DatabaseContainer } from '@/database/DatabaseContainer';
import config from '../../mikro-orm.config';
import { isProd } from '@/lib/env';
import { logger } from '@/lib/logger';

let orm: MikroORM | undefined;

const globalForOrm = globalThis as unknown as { orm: MikroORM | undefined };

/**
 * @deprecated Use DatabaseContainer.getInstance().getEntityManager() instead
 *
 * Legacy function for backward compatibility.
 * Maintained to support gradual migration to new database architecture.
 */
export async function getORM(): Promise<MikroORM> {
  try {
    // Try to use new DatabaseContainer
    const db = DatabaseContainer.getInstance();
    return db.getORM();
  } catch {
    // Fallback to old implementation if container not initialized
    return getLegacyORM();
  }
}

/**
 * @deprecated Use DatabaseContainer.getInstance().getEntityManager() instead
 *
 * Legacy function for backward compatibility.
 * Maintained to support gradual migration to new database architecture.
 */
export async function getEM(): Promise<EntityManager> {
  try {
    // Try to use new DatabaseContainer
    const db = DatabaseContainer.getInstance();
    return db.getEntityManager();
  } catch {
    // Fallback to old implementation if container not initialized
    const orm = await getLegacyORM();
    return orm.em.fork();
  }
}

/**
 * Initialize database container
 * Call this during app initialization to set up the database
 */
export async function initializeDatabase(): Promise<MikroORM> {
  try {
    const db = await DatabaseContainer.initialize();
    return db.getORM();
  } catch {
    // Fallback to legacy initialization
    return getLegacyORM();
  }
}

/**
 * Legacy ORM initialization (fallback)
 */
async function getLegacyORM(): Promise<MikroORM> {
  // In development, use global to preserve across hot reloads
  if (!isProd()) {
    if (!globalForOrm.orm) {
      globalForOrm.orm = await MikroORM.init(config);

      // Run migrations in development if pending
      try {
        const migrator = globalForOrm.orm.getMigrator();
        const pending = await migrator.getPendingMigrations();
        if (pending.length > 0) {
          logger.info(`Running ${pending.length} pending migrations...`);
          await migrator.up();
          logger.info('Migrations completed successfully');
        }
      } catch (error) {
        logger.error({ error }, 'Migration error');
      }

      // Run default seeder after migrations in development
      try {
        const { DatabaseSeeder } = await import('@/seeders/DatabaseSeeder');
        const seeder = globalForOrm.orm.getSeeder();
        await seeder.seed(DatabaseSeeder);
        logger.info('Default seeder completed successfully');
      } catch (error) {
        logger.error({ error }, 'Seeder error');
      }
    }
    return globalForOrm.orm;
  }

  // In production, create a singleton instance
  if (!orm) {
    orm = await MikroORM.init(config);

    // Run migrations in production if pending
    try {
      const migrator = orm.getMigrator();
      const pending = await migrator.getPendingMigrations();
      if (pending.length > 0) {
        logger.info(`Running ${pending.length} pending migrations...`);
        await migrator.up();
        logger.info('Migrations completed successfully');
      }
    } catch (error) {
      logger.error({ error }, 'Migration error');
    }

    // Run default seeder after migrations
    try {
      const { DatabaseSeeder } = await import('@/seeders/DatabaseSeeder');
      const seeder = orm.getSeeder();
      await seeder.seed(DatabaseSeeder);
      logger.info('Default seeder completed successfully');
    } catch (error) {
      logger.error({ error }, 'Seeder error');
      // Don't throw - allow app to start even if seeder fails
    }
  }
  return orm;
}
