import { EntityManager, FilterQuery, FindOptions, Loaded, QueryOrder } from '@mikro-orm/core';
import {
  BaseRepository,
  PaginationParams,
  PaginatedResult,
} from '@/database/repositories/BaseRepository';
import { UserEntity, UserRole } from '@/entities/User.entity';

/**
 * User-specific repository
 */
export class UserRepository extends BaseRepository<UserEntity> {
  constructor(em: EntityManager) {
    super(em);
  }

  getEntityName(): typeof UserEntity {
    return UserEntity;
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.em.findOne(UserEntity, { email });
  }

  /**
   * Find users by role
   */
  async findByRole(
    role: UserRole,
    options?: FindOptions<UserEntity>
  ): Promise<Loaded<UserEntity>[]> {
    return this.em.find(UserEntity, { role }, options);
  }

  /**
   * Search users by name or email
   */
  async search(query: string, pagination: PaginationParams): Promise<PaginatedResult<UserEntity>> {
    const filter: FilterQuery<UserEntity> = {
      $or: [{ email: { $like: `%${query}%` } }, { name: { $like: `%${query}%` } }],
    };

    return this.findAndCount(filter, pagination, {
      orderBy: { createdAt: QueryOrder.DESC },
    });
  }

  /**
   * Paginate users with sorting
   */
  async paginate(
    pagination: PaginationParams,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResult<UserEntity>> {
    return this.findAndCount({}, pagination, {
      orderBy: {
        [sortBy]: sortOrder === 'asc' ? QueryOrder.ASC : QueryOrder.DESC,
      },
    });
  }

  /**
   * Check if email exists
   */
  async emailExists(email: string): Promise<boolean> {
    return this.exists({ email });
  }

  /**
   * Get user count by role
   */
  async countByRole(role: UserRole): Promise<number> {
    return this.count({ role });
  }
}
