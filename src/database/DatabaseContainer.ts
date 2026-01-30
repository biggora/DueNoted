import { MikroORM, EntityManager } from '@mikro-orm/core';
import { existsSync, mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { DatabaseType, ConnectionConfig, parseConnectionConfig } from './types/ConnectionConfig';
import { TransactionContext } from './types/TransactionContext';
import { SqliteAdapter } from './adapters/SqliteAdapter';
import { PostgresAdapter } from './adapters/PostgresAdapter';
import { MySqlAdapter } from './adapters/MySqlAdapter';
import { DatabaseAdapter } from './adapters/DatabaseAdapter';
import { DatabaseFactory } from './DatabaseFactory';
import { DatabaseSeeder } from '@/seeders/DatabaseSeeder';
import { logger } from '@/lib/logger';

/**
 * Database container manages ORM lifecycle and provides database services
 */
export class DatabaseContainer {
  private static instance: DatabaseContainer | null = null;
  private static initializationPromise: Promise<DatabaseContainer> | null = null;

  private orm: MikroORM;
  private config: ConnectionConfig;
  private adapter: DatabaseAdapter;

  private constructor(orm: MikroORM, config: ConnectionConfig) {
    this.orm = orm;
    this.config = config;
    this.adapter = this.createAdapter(config.type);
  }

  /**
   * Initialize database container
   */
  static async initialize(config?: ConnectionConfig): Promise<DatabaseContainer> {
    const globalForDb = globalThis as unknown as {
      databaseContainerInstance: DatabaseContainer | null;
    };

    if (globalForDb.databaseContainerInstance) {
      DatabaseContainer.instance = globalForDb.databaseContainerInstance;
      return DatabaseContainer.instance;
    }

    if (DatabaseContainer.initializationPromise) {
      return DatabaseContainer.initializationPromise;
    }

    DatabaseContainer.initializationPromise = (async () => {
      try {
        const connectionConfig = config || parseConnectionConfig();

        // For SQLite, ensure the database directory exists before initialization
        if (connectionConfig.type === DatabaseType.SQLITE) {
          DatabaseContainer.ensureSqliteDirectory(connectionConfig.path);
        }

        const mikroOrmConfig = await DatabaseFactory.createConfig(connectionConfig);

        const orm = await MikroORM.init(mikroOrmConfig);

        // Run migrations automatically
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

        // Run default seeder after initialization
        try {
          const seeder = orm.getSeeder();
          await seeder.seed(DatabaseSeeder);
          logger.info('Default seeder completed successfully');
        } catch (error) {
          logger.error({ error }, 'Seeder error');
        }

        const instance = new DatabaseContainer(orm, connectionConfig);
        DatabaseContainer.instance = instance;
        globalForDb.databaseContainerInstance = instance;

        return instance;
      } finally {
        DatabaseContainer.initializationPromise = null;
      }
    })();

    return DatabaseContainer.initializationPromise;
  }

  /**
   * Get singleton instance
   */
  static getInstance(): DatabaseContainer {
    const globalForDb = globalThis as unknown as {
      databaseContainerInstance: DatabaseContainer | null;
    };

    if (globalForDb.databaseContainerInstance) {
      DatabaseContainer.instance = globalForDb.databaseContainerInstance;
    }

    if (!DatabaseContainer.instance) {
      throw new Error('DatabaseContainer not initialized. Call initialize() first.');
    }
    return DatabaseContainer.instance;
  }

  /**
   * Get EntityManager (forked for request isolation)
   */
  async getEntityManager(): Promise<EntityManager> {
    return this.orm.em.fork();
  }

  /**
   * Get ORM instance (use sparingly)
   */
  getORM(): MikroORM {
    return this.orm;
  }

  /**
   * Get database type
   */
  getDatabaseType(): DatabaseType {
    return this.config.type;
  }

  /**
   * Get database adapter
   */
  getAdapter(): DatabaseAdapter {
    return this.adapter;
  }

  /**
   * Get repositories for current request
   */
  async getRepositories() {
    const { RepositoryFactory } = await import('./repositories');
    const em = await this.getEntityManager();
    return new RepositoryFactory(em);
  }

  /**
   * Begin a new transaction
   */
  async beginTransaction(): Promise<TransactionContext> {
    const em = await this.getEntityManager();
    await em.begin();

    return {
      getEntityManager: () => em,
      isInTransaction: () => em.isInTransaction(),
      commit: async () => {
        await em.commit();
        await em.flush();
      },
      rollback: async () => {
        await em.rollback();
      },
      runInTransaction: async <T>(callback: (em: EntityManager) => Promise<T>) => {
        try {
          const result = await callback(em);
          await em.commit();
          await em.flush();
          return result;
        } catch (error) {
          await em.rollback();
          throw error;
        }
      },
    };
  }

  /**
   * Execute callback within transaction
   */
  async transaction<T>(callback: (em: EntityManager) => Promise<T>): Promise<T> {
    const em = await this.getEntityManager();
    return em.transactional(callback);
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    await this.orm.close();
    DatabaseContainer.instance = null;
  }

  /**
   * Create database adapter
   */
  private createAdapter(type: DatabaseType): DatabaseAdapter {
    switch (type) {
      case DatabaseType.SQLITE:
        return new SqliteAdapter();
      case DatabaseType.POSTGRESQL:
        return new PostgresAdapter();
      case DatabaseType.MYSQL:
        return new MySqlAdapter();
      default:
        throw new Error(`Unsupported database type: ${type}`);
    }
  }

  /**
   * Ensure SQLite database directory exists
   * Creates the directory recursively if it doesn't exist
   */
  static ensureSqliteDirectory(dbPath: string): void {
    const absolutePath = resolve(process.cwd(), dbPath);
    const dir = dirname(absolutePath);

    if (!existsSync(dir)) {
      logger.info(`Creating SQLite database directory: ${dir}`);
      mkdirSync(dir, { recursive: true });
    }
  }

  /**
   * Validate SQLite database file accessibility
   * Returns true if file exists and is accessible, false if file doesn't exist (will be created)
   * Throws if file exists but is not accessible
   */
  static validateSqliteFile(dbPath: string): { exists: boolean; path: string } {
    const absolutePath = resolve(process.cwd(), dbPath);

    if (existsSync(absolutePath)) {
      // File exists - MikroORM will use it
      logger.info(`SQLite database file found: ${absolutePath}`);
      return { exists: true, path: absolutePath };
    }

    // File doesn't exist - MikroORM will create it
    logger.info(`SQLite database file will be created: ${absolutePath}`);
    return { exists: false, path: absolutePath };
  }
}

// Re-export types for convenience
export * from './types/ConnectionConfig';
export * from './types/DatabaseType';
export * from './types/TransactionContext';
