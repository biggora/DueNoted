import { defineConfig } from '@mikro-orm/sqlite';
import { Migrator } from '@mikro-orm/migrations';
import { FileCacheAdapter } from '@mikro-orm/core';
import { CategorySchema } from '@/entities/Category.entity';
import { ReminderSchema } from '@/entities/Reminder.entity';
import { SubscriptionSchema } from '@/entities/Subscription.entity';
import { PasswordResetTokenSchema } from '@/entities/PasswordResetToken.entity';
import { SettingSchema } from '@/entities/Setting.entity';
import { UserSchema } from '@/entities/User.entity';
import { DocumentSchema } from '@/entities/Document.entity';
import { NotificationSchema } from '@/entities/Notification.entity';
import { RefreshTokenSchema } from '@/entities/RefreshToken.entity';
import { DocumentTypeSchema } from '@/entities/DocumentType.entity';
import { AuditLogSchema } from '@/entities/AuditLog.entity';
import { ApiKeySchema } from '@/entities/ApiKey.entity';
import { AuthProviderSchema } from '@/entities/AuthProvider.entity';
import { UserIdentitySchema } from '@/entities/UserIdentity.entity';
import { BaseEntitySchema } from '@/entities/BaseEntity.entity';
import { InitialSchema } from './migrations/InitialSchema';
import { isProd } from '@/lib/env';

export default defineConfig({
  dbName:
    process.env.DB_NAME ||
    (process.env.DATABASE_URL ? process.env.DATABASE_URL.replace('file:', '') : './data/noteme.db'),
  entities: [
    BaseEntitySchema,
    AuditLogSchema,
    CategorySchema,
    DocumentSchema,
    DocumentTypeSchema,
    NotificationSchema,
    RefreshTokenSchema,
    ReminderSchema,
    SubscriptionSchema,
    UserSchema,
    PasswordResetTokenSchema,
    SettingSchema,
    ApiKeySchema,
    AuthProviderSchema,
    UserIdentitySchema,
  ],
  baseDir: process.cwd(),
  extensions: [Migrator],
  migrations: {
    migrationsList: [InitialSchema],
  },
  seeder: {
    path: 'dist/seeders',
    pathTs: 'src/seeders',
  },
  debug: isProd(),
  // Ensure metadata is cached properly in production with writable directory
  metadataCache: {
    enabled: true,
    pretty: isProd(),
    adapter: FileCacheAdapter,
    options: {
      cacheDir: isProd() ? '/app/temp' : './temp',
    },
  },
});
