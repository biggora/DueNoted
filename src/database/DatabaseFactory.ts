import { Migrator } from '@mikro-orm/migrations';
import { SeedManager } from '@mikro-orm/seeder';
import { DatabaseType, ConnectionConfig } from './types/ConnectionConfig';

// Import all entity schemas
import { UserSchema } from '@/entities/User.entity';
import { SubscriptionSchema } from '@/entities/Subscription.entity';
import { DocumentSchema } from '@/entities/Document.entity';
import { CategorySchema } from '@/entities/Category.entity';
import { ReminderSchema } from '@/entities/Reminder.entity';
import { NotificationSchema } from '@/entities/Notification.entity';
import { RefreshTokenSchema } from '@/entities/RefreshToken.entity';
import { PasswordResetTokenSchema } from '@/entities/PasswordResetToken.entity';
import { AuditLogSchema } from '@/entities/AuditLog.entity';
import { ApiKeySchema } from '@/entities/ApiKey.entity';
import { AuthProviderSchema } from '@/entities/AuthProvider.entity';
import { UserIdentitySchema } from '@/entities/UserIdentity.entity';
import { DocumentTypeSchema } from '@/entities/DocumentType.entity';
import { SettingSchema } from '@/entities/Setting.entity';

// Import migrations
import { InitialSchema } from '../../migrations/InitialSchema';
import { AddSubscriptionAmountUnknown } from '../../migrations/AddSubscriptionAmountUnknown';
import { AddUserNotificationWebhook } from '../../migrations/AddUserNotificationWebhook';
import { AddUserNotificationWebhooks } from '../../migrations/AddUserNotificationWebhooks';

const ALL_ENTITIES = [
  UserSchema,
  SubscriptionSchema,
  DocumentSchema,
  CategorySchema,
  ReminderSchema,
  NotificationSchema,
  RefreshTokenSchema,
  PasswordResetTokenSchema,
  AuditLogSchema,
  ApiKeySchema,
  AuthProviderSchema,
  UserIdentitySchema,
  DocumentTypeSchema,
  SettingSchema,
];

const ALL_MIGRATIONS = [
  InitialSchema,
  AddSubscriptionAmountUnknown,
  AddUserNotificationWebhook,
  AddUserNotificationWebhooks,
];

/**
 * Factory for creating database configurations
 */
export class DatabaseFactory {
  /**
   * Create MikroORM configuration based on database type
   */
  static async createConfig(config: ConnectionConfig) {
    const baseConfig = {
      entities: ALL_ENTITIES,
      baseDir: process.cwd(),
      extensions: [Migrator, SeedManager],
      debug: config.debug ?? false,
    };

    switch (config.type) {
      case DatabaseType.SQLITE: {
        const { SqliteDriver, defineConfig } = await import('@mikro-orm/sqlite');
        return defineConfig({
          ...baseConfig,
          dbName: config.path,
          driver: SqliteDriver,
          migrations: {
            migrationsList: ALL_MIGRATIONS,
          },
          seeder: {
            path: 'dist/seeders',
            pathTs: 'src/seeders',
          },
        });
      }

      case DatabaseType.POSTGRESQL: {
        const { PostgreSqlDriver, defineConfig } = await import('@mikro-orm/postgresql');
        return defineConfig({
          ...baseConfig,
          dbName: config.database,
          driver: PostgreSqlDriver,
          host: config.host,
          port: config.port,
          user: config.user,
          password: config.password,
          schema: config.schema || 'public',
          migrations: {
            migrationsList: ALL_MIGRATIONS,
          },
          seeder: {
            path: 'dist/seeders',
            pathTs: 'src/seeders',
          },
        });
      }

      case DatabaseType.MYSQL: {
        const { MySqlDriver, defineConfig } = await import('@mikro-orm/mysql');
        return defineConfig({
          ...baseConfig,
          dbName: config.database,
          driver: MySqlDriver,
          host: config.host,
          port: config.port,
          user: config.user,
          password: config.password,
          migrations: {
            migrationsList: ALL_MIGRATIONS,
          },
          seeder: {
            path: 'dist/seeders',
            pathTs: 'src/seeders',
          },
        });
      }

      default:
        // @ts-expect-error - config.type narrowing
        throw new Error(`Unsupported database type: ${config.type}`);
    }
  }

  /**
   * Get all entity schemas (useful for migrations)
   */
  static getAllEntities() {
    return ALL_ENTITIES;
  }
}
