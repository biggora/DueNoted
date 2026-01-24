import { EntityManager, EntityData, FilterQuery, FindOptions } from '@mikro-orm/core';
import { BaseEntity } from '@/entities/BaseEntity.entity';

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page: number;
  limit: number;
}

/**
 * Paginated result
 */
export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

/**
 * Base repository interface with common CRUD operations
 */
export interface IBaseRepository<T extends BaseEntity> {
  /**
   * Find entity by ID
   */
  findById(id: string, options?: FindOptions<T>): Promise<T | null>;

  /**
   * Find all entities matching filter
   */
  find(filter: FilterQuery<T>, options?: FindOptions<T>): Promise<T[]>;

  /**
   * Find and count ( for pagination)
   */
  findAndCount(
    filter: FilterQuery<T>,
    pagination: PaginationParams,
    options?: FindOptions<T>
  ): Promise<PaginatedResult<T>>;

  /**
   * Create new entity
   */
  create(data: Partial<EntityData<T>>): T;

  /**
   * Update entity
   */
  update(entity: T, data: Partial<EntityData<T>>): Promise<T>;

  /**
   * Delete entity
   */
  delete(entity: T): Promise<void>;

  /**
   * Count entities matching filter
   */
  count(filter?: FilterQuery<T>): Promise<number>;

  /**
   * Check if entity exists
   */
  exists(filter: FilterQuery<T>): Promise<boolean>;

  /**
   * Save entity (create or update)
   */
  save(entity: T): Promise<void>;

  /**
   * Save multiple entities
   */
  saveMany(entities: T[]): Promise<void>;
}

/**
 * Base repository implementation
 */
export abstract class BaseRepository<T extends BaseEntity> implements IBaseRepository<T> {
  constructor(protected readonly em: EntityManager) {}

  abstract getEntityName(): string;

  async findById(id: string, options?: FindOptions<T>): Promise<T | null> {
    // @ts-expect-error - MikroORM type compatibility
    return this.em.findOne(this.getEntityName() as never, { id } as never, options);
  }

  async find(filter: FilterQuery<T>, options?: FindOptions<T>): Promise<T[]> {
    // @ts-expect-error - MikroORM Loaded type compatibility
    return this.em.find(this.getEntityName() as never, filter, options) as T[];
  }

  async findAndCount(
    filter: FilterQuery<T>,
    pagination: PaginationParams,
    options?: FindOptions<T>
  ): Promise<PaginatedResult<T>> {
    const { page, limit } = pagination;
    const offset = (page - 1) * limit;

    const [data, total] = await this.em.findAndCount(this.getEntityName() as never, filter, {
      ...options,
      limit,
      offset,
    } as never);

    return {
      data: data as T[],
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  create(data: Partial<EntityData<T>>): T {
    // @ts-expect-error - MikroORM EntityData type compatibility
    return this.em.create(this.getEntityName() as never, data);
  }

  async update(entity: T, data: Partial<EntityData<T>>): Promise<T> {
    // @ts-expect-error - MikroORM assign type compatibility
    this.em.assign(entity, data);
    await this.em.persist(entity).flush();
    return entity;
  }

  async delete(entity: T): Promise<void> {
    await this.em.remove(entity).flush();
  }

  async count(filter?: FilterQuery<T>): Promise<number> {
    return this.em.count(this.getEntityName() as never, filter || {});
  }

  async exists(filter: FilterQuery<T>): Promise<boolean> {
    const count = await this.count(filter);
    return count > 0;
  }

  async save(entity: T): Promise<void> {
    await this.em.persist(entity).flush();
  }

  async saveMany(entities: T[]): Promise<void> {
    this.em.persist(entities);
    await this.em.flush();
  }
}
