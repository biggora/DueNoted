import { ConnectionConfig } from '@/database/types/ConnectionConfig';
import { Constructor } from '@mikro-orm/core';

/**
 * Database adapter interface for database-specific operations
 */
export interface DatabaseAdapter {
  /**
   * Get database-specific MikroORM driver constructor
   */
  getDriver(): Constructor<unknown>;

  /**
   * Get database-specific configuration
   */
  getConfig(config: ConnectionConfig): Record<string, unknown>;

  /**
   * Get migration path for this database type
   */
  getMigrationPath(): string;

  /**
   * Check if database supports a specific feature
   */
  supportsFeature(feature: string): boolean;
}
