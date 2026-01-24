import { EntityManager } from '@mikro-orm/core';
import { UserRepository } from '@/database/repositories/UserRepository';
import { SubscriptionRepository } from '@/database/repositories/SubscriptionRepository';
import { DocumentRepository } from '@/database/repositories/DocumentRepository';
import { ReminderRepository } from '@/database/repositories/ReminderRepository';
import { CategoryRepository } from '@/database/repositories/CategoryRepository';
import { NotificationRepository } from '@/database/repositories/NotificationRepository';
import {
  BaseRepository,
  IBaseRepository,
  PaginationParams,
  PaginatedResult,
} from '@/database/repositories/BaseRepository';

/**
 * Repository factory for creating repository instances
 */
export class RepositoryFactory {
  constructor(private readonly em: EntityManager) {}

  get user(): UserRepository {
    return new UserRepository(this.em);
  }

  get subscription(): SubscriptionRepository {
    return new SubscriptionRepository(this.em);
  }

  get document(): DocumentRepository {
    return new DocumentRepository(this.em);
  }

  get reminder(): ReminderRepository {
    return new ReminderRepository(this.em);
  }

  get category(): CategoryRepository {
    return new CategoryRepository(this.em);
  }

  get notification(): NotificationRepository {
    return new NotificationRepository(this.em);
  }
}

// Re-export repositories
export type { UserRepository } from './UserRepository';
export type { SubscriptionRepository } from './SubscriptionRepository';
export type { DocumentRepository } from './DocumentRepository';
export type { ReminderRepository } from './ReminderRepository';
export type { CategoryRepository } from './CategoryRepository';
export type { NotificationRepository } from './NotificationRepository';
export type { PaginationParams, PaginatedResult };
export type { BaseRepository, IBaseRepository };
