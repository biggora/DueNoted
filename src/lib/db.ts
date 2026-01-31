import 'reflect-metadata';
import { MikroORM, EntityManager } from '@mikro-orm/core';
import { DatabaseContainer } from '@/database/DatabaseContainer';
import { logger } from '@/lib/logger';

/**
 * Get ORM instance
 *
 * Convenience wrapper around DatabaseContainer that auto-initializes if needed.
 * Uses DatabaseContainer singleton for consistent database access.
 *
 * @returns Promise<MikroORM> The ORM instance
 */
export async function getORM(): Promise<MikroORM> {
  const db = await ensureInitialized();
  return db.getORM();
}

/**
 * Get EntityManager instance (forked for request isolation)
 *
 * Convenience wrapper around DatabaseContainer that auto-initializes if needed.
 * Returns a forked EntityManager for safe concurrent use.
 *
 * @returns Promise<EntityManager> A forked EntityManager instance
 */
export async function getEM(): Promise<EntityManager> {
  const db = await ensureInitialized();
  return db.getEntityManager();
}

/**
 * Initialize database container
 *
 * Call this during app initialization to set up the database.
 * Safe to call multiple times - will return an existing instance if already initialized.
 *
 * @returns Promise<MikroORM> The ORM instance
 * @throws Error if database initialization fails
 */
export async function initializeDatabase(): Promise<MikroORM> {
  try {
    const db = await DatabaseContainer.initialize();
    return db.getORM();
  } catch (error) {
    logger.error(
      { error },
      'Failed to initialize database during startup. Check DATABASE_URL and database connectivity.'
    );
    throw new Error(
      `Database initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      { cause: error }
    );
  }
}

/**
 * Ensure DatabaseContainer is initialized, auto-initializing if needed.
 * Logs and re-throws errors with context if initialization fails.
 *
 * @throws Error if database initialization fails
 */
async function ensureInitialized(): Promise<DatabaseContainer> {
  try {
    return DatabaseContainer.getInstance();
  } catch {
    // Container not initialized - initialize it now
    try {
      return await DatabaseContainer.initialize();
    } catch (error) {
      logger.error(
        { error },
        'Failed to initialize database. Check DATABASE_URL and database connectivity.'
      );
      throw new Error(
        `Database initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { cause: error }
      );
    }
  }
}
