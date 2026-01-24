import { DatabaseAdapter } from '@/database/adapters/DatabaseAdapter';
import { ClientServerConfig } from '@/database/types/ConnectionConfig';
import { MySqlDriver } from '@mikro-orm/mysql';

export class MySqlAdapter implements DatabaseAdapter {
  getDriver() {
    return MySqlDriver;
  }

  getConfig(config: ClientServerConfig) {
    return {
      dbName: config.database,
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      pool: config.pool || { min: 2, max: 10 },
    };
  }

  getMigrationPath(): string {
    return 'migrations/mysql';
  }

  supportsFeature(feature: string): boolean {
    const features: Record<string, boolean> = {
      'foreign-keys': true,
      'json-columns': true, // Since 5.7.8
      'array-columns': false,
      'full-text-search': true,
      'connection-pooling': true,
    };
    return features[feature] ?? false;
  }

  /**
   * MySQL-specific optimizations can be added here
   * Currently, no runtime optimizations needed
   */
  async optimizeConnection(): Promise<void> {
    // MySQL-specific optimizations would go here
    // For example, setting SQL mode can be done in MikroORM config
  }
}
