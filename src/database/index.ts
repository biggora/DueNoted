/**
 * DueNoted Database Container Module
 *
 * Provides a database-agnostic layer for data access with support for:
 * - SQLite (default)
 * - PostgreSQL
 * - MySQL/MariaDB
 *
 * @example
 * ```TypeScript
 * import { DatabaseContainer } from '@/database';
 *
 * // Initialize a database (call during app startup)
 * await DatabaseContainer.initialize();
 *
 * // Get repositories
 * const db = DatabaseContainer.getInstance();
 * const repos = await db.getRepositories();
 * const users = await repos.user.paginate({ page: 1, limit: 10 });
 *
 * // Use services
 * import { UserService } from '@/database/services';
 * const userService = new UserService();
 * const user = await userService.getUserById(id);
 * ```
 */

// Core container
export { DatabaseContainer } from './DatabaseContainer';

// Types
export * from './types/DatabaseType';
export * from './types/ConnectionConfig';
export * from './types/TransactionContext';

// Repositories
export type { IBaseRepository } from './repositories/BaseRepository';
export type { BaseRepository } from './repositories/BaseRepository';
export type { PaginationParams, PaginatedResult } from './repositories/BaseRepository';
export type { UserRepository } from './repositories/UserRepository';
export type { SubscriptionRepository } from './repositories/SubscriptionRepository';
export type { DocumentRepository } from './repositories/DocumentRepository';
export type { ReminderRepository } from './repositories/ReminderRepository';
export type { CategoryRepository } from './repositories/CategoryRepository';
export type { NotificationRepository } from './repositories/NotificationRepository';
export type { RepositoryFactory } from './repositories';

// Services
export type { BaseService } from './services/BaseService';
export type { UserService } from './services/UserService';
export type { SubscriptionService } from './services/SubscriptionService';
export type { DocumentService } from './services/DocumentService';
export type { ReminderService } from './services/ReminderService';
export type { CategoryService } from './services/CategoryService';
export type { NotificationService } from './services/NotificationService';
export type { ServiceFactory } from './services';

// Adapters
export type { SqliteAdapter } from './adapters/SqliteAdapter';
export type { PostgresAdapter } from './adapters/PostgresAdapter';
export type { MySqlAdapter } from './adapters/MySqlAdapter';
export type { DatabaseAdapter } from './adapters/DatabaseAdapter';

// Factory
export type { DatabaseFactory } from './DatabaseFactory';
