import { DatabaseAdapter } from '@/database/adapters/DatabaseAdapter';
import { SqliteConfig } from '@/database/types/ConnectionConfig';
import { SqliteDriver } from '@mikro-orm/sqlite';

export class SqliteAdapter implements DatabaseAdapter {
  getDriver() {
    return SqliteDriver;
  }

  getConfig(config: SqliteConfig) {
    return {
      dbName: config.path,
      type: 'sqlite',
    };
  }

  getMigrationPath(): string {
    return 'migrations/sqlite';
  }

  supportsFeature(feature: string): boolean {
    const features: Record<string, boolean> = {
      'foreign-keys': true,
      'json-columns': true,
      'array-columns': false,
      'full-text-search': true,
      'connection-pooling': false,
    };
    return features[feature] ?? false;
  }

  /**
   * SQLite-specific optimizations can be added here
   * Currently, no runtime optimizations needed
   */
  async optimizeConnection(): Promise<void> {
    // SQLite optimizations would be done via PRAGMA statements
    // These can be configured in MikroORM config if needed
  }
}
