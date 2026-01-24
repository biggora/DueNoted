import { DatabaseAdapter } from '@/database/adapters/DatabaseAdapter';
import { ClientServerConfig } from '@/database/types/ConnectionConfig';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';

export class PostgresAdapter implements DatabaseAdapter {
  getDriver() {
    return PostgreSqlDriver;
  }

  getConfig(config: ClientServerConfig) {
    return {
      dbName: config.database,
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      schema: config.schema || 'public',
      pool: config.pool || { min: 2, max: 10 },
    };
  }

  getMigrationPath(): string {
    return 'migrations/postgresql';
  }

  supportsFeature(feature: string): boolean {
    const features: Record<string, boolean> = {
      'foreign-keys': true,
      'json-columns': true, // JSONB
      'array-columns': true,
      'full-text-search': true,
      'connection-pooling': true,
    };
    return features[feature] ?? false;
  }

  /**
   * PostgreSQL-specific optimizations can be added here
   * Currently, no runtime optimizations needed
   */
  async optimizeConnection(): Promise<void> {
    // PostgreSQL-specific optimizations would go here
    // These are typically done at the database level rather than per connection
  }
}
