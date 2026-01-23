import { defineConfig } from '@mikro-orm/sqlite';
import { Migrator } from '@mikro-orm/migrations';
import { FileCacheAdapter } from '@mikro-orm/core';
import { TsMorphMetadataProvider } from '@mikro-orm/reflection';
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
  // Use TsMorphMetadataProvider in production (Docker) where SWC strips metadata and we need to read from source files
  // In development, default reflection works better with Next.js hot reloading
  metadataProvider: process.env.NODE_ENV === 'production' ? TsMorphMetadataProvider : undefined,
  entitiesTs:
    process.env.NODE_ENV === 'production'
      ? ['./src/entities/*.ts', '!./src/entities/*.d.ts']
      : undefined,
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
  // Ensure metadata is cached properly in production with writable directory
  metadataCache: {
    enabled: true,
    pretty: process.env.NODE_ENV !== 'production',
    adapter: FileCacheAdapter,
    options: {
      cacheDir: process.env.NODE_ENV === 'production' ? '/app/temp' : './temp',
    },
  },
});
