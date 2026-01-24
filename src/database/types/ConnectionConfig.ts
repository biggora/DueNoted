import { DatabaseType } from '@/database/types/DatabaseType';

// Re-export DatabaseType for convenience
export { DatabaseType } from './DatabaseType';

/**
 * Base connection configuration
 */
export interface BaseConnectionConfig {
  type: DatabaseType;
  debug?: boolean;
  migrations?: {
    path: string;
    pathTs: string;
  };
}

/**
 * SQLite-specific configuration
 */
export interface SqliteConfig extends BaseConnectionConfig {
  type: DatabaseType.SQLITE;
  path: string; // e.g., './data/duenoted.db'
}

/**
 * PostgreSQL/MySQL configuration
 */
export interface ClientServerConfig extends BaseConnectionConfig {
  type: DatabaseType.POSTGRESQL | DatabaseType.MYSQL;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
  pool?: {
    min: number;
    max: number;
  };
  schema?: string;
}

/**
 * Union type for all database configurations
 */
export type ConnectionConfig = SqliteConfig | ClientServerConfig;

/**
 * Validate and parse connection from environment
 */
export function parseConnectionConfig(): ConnectionConfig {
  const dbType = (process.env.DB_TYPE || DatabaseType.SQLITE) as DatabaseType;

  if (dbType === DatabaseType.SQLITE) {
    return {
      type: DatabaseType.SQLITE,
      path: process.env.DATABASE_URL?.replace('file:', '') || './data/duenoted.db',
      debug: process.env.NODE_ENV !== 'production',
    };
  }

  // For PostgreSQL/MySQL
  const config: ClientServerConfig = {
    type: dbType,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || dbType === DatabaseType.POSTGRESQL ? '5432' : '3306'),
    database: process.env.DB_NAME || 'duenoted',
    user: process.env.DB_USER || 'duenoted',
    password: process.env.DB_PASSWORD || 'password',
    debug: process.env.NODE_ENV !== 'production',
  };

  // Optional fields
  if (process.env.DB_SSL === 'true') {
    config.ssl = true;
  }

  if (process.env.DB_POOL_MIN || process.env.DB_POOL_MAX) {
    config.pool = {
      min: parseInt(process.env.DB_POOL_MIN || '2'),
      max: parseInt(process.env.DB_POOL_MAX || '10'),
    };
  }

  if (process.env.DB_SCHEMA) {
    config.schema = process.env.DB_SCHEMA;
  }

  return config;
}
