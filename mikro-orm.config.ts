import { defineConfig } from '@mikro-orm/sqlite';
import { Migrator } from '@mikro-orm/migrations';
import { SeedManager } from '@mikro-orm/seeder';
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
import { InitialSchema } from './migrations/InitialSchema';
import { AddSubscriptionAmountUnknown } from './migrations/AddSubscriptionAmountUnknown';
import { AddUserNotificationWebhook } from './migrations/AddUserNotificationWebhook';
import { AddUserNotificationWebhooks } from './migrations/AddUserNotificationWebhooks';
import { AddPerformanceIndexes } from './migrations/AddPerformanceIndexes';
import { isProd } from '@/lib/env';

export default defineConfig({
  dbName:
    process.env.DB_NAME ||
    (process.env.DATABASE_URL ? process.env.DATABASE_URL.replace('file:', '') : './data/noteme.db'),
  entities: [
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
  extensions: [Migrator, SeedManager],
  migrations: {
    migrationsList: [
      InitialSchema,
      AddSubscriptionAmountUnknown,
      AddUserNotificationWebhook,
      AddUserNotificationWebhooks,
      AddPerformanceIndexes,
    ],
  },
  seeder: {
    path: 'dist/seeders',
    pathTs: 'src/seeders',
  },
  debug: !isProd(),
});
