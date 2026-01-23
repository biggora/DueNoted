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
import { InitialSchema } from './migrations/InitialSchema';
import { isProd } from '@/lib/env';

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
  entitiesTs: ['./src/entities/**/*.ts'],
  baseDir: process.cwd(),
  // Use TsMorphMetadataProvider in production (Docker) where SWC strips metadata and we need to read from source files
  // In development, default reflection works better with Next.js hot reloading
  metadataProvider: isProd() ? TsMorphMetadataProvider : undefined,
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
