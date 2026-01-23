import { defineConfig } from '@mikro-orm/sqlite';
import { Migrator } from '@mikro-orm/migrations';
import { Category } from '@/entities/Category';
import { Reminder } from '@/entities/Reminder';
import { Subscription } from '@/entities/Subscription';
import { PasswordResetToken } from '@/entities/PasswordResetToken';
import { Setting } from '@/entities/Setting';
import { User } from '@/entities/User';
import { Document } from '@/entities/Document';
import { Notification } from '@/entities/Notification';
import { RefreshToken } from '@/entities/RefreshToken';

import { DocumentType } from '@/entities/DocumentType';
import { AuditLog } from '@/entities/AuditLog';
import { ApiKey } from '@/entities/ApiKey';
import { AuthProvider } from '@/entities/AuthProvider';
import { UserIdentity } from '@/entities/UserIdentity';

export default defineConfig({
  dbName:
    process.env.DB_NAME ||
    (process.env.DATABASE_URL ? process.env.DATABASE_URL.replace('file:', '') : './data/noteme.db'),
  entities: [
    AuditLog,
    Category,
    Document,
    DocumentType,
    Notification,
    RefreshToken,
    Reminder,
    Subscription,
    User,
    PasswordResetToken,
    Setting,
    ApiKey,
    AuthProvider,
    UserIdentity,
  ],
  extensions: [Migrator],
  migrations: {
    path: 'dist/migrations',
    pathTs: 'migrations', // Using root migrations folder as per structure
    glob: '!(*.d).{js,ts}',
  },
  seeder: {
    path: 'dist/seeders',
    pathTs: 'src/seeders',
  },
  debug: process.env.NODE_ENV !== 'production',
});
