import { EntityManager, FindOptions, Loaded } from '@mikro-orm/core';
import { BaseRepository } from '@/database/repositories/BaseRepository';
import { CategoryEntity } from '@/entities/Category.entity';

/**
 * Category-specific repository
 */
export class CategoryRepository extends BaseRepository<CategoryEntity> {
  constructor(em: EntityManager) {
    super(em);
  }

  getEntityName(): typeof CategoryEntity {
    return CategoryEntity;
  }

  /**
   * Find categories by user
   */
  async findByUser(
    userId: string,
    options?: FindOptions<CategoryEntity>
  ): Promise<Loaded<CategoryEntity>[]> {
    return this.em.find(
      CategoryEntity,
      {
        $or: [{ isSystem: true }, { user: userId }],
      },
      {
        orderBy: { sortOrder: 'ASC', name: 'ASC' },
        ...options,
      }
    );
  }

  /**
   * Find system categories
   */
  async findSystemCategories(
    options?: FindOptions<CategoryEntity>
  ): Promise<Loaded<CategoryEntity>[]> {
    return this.em.find(CategoryEntity, { isSystem: true }, options);
  }

  /**
   * Update sort order for categories
   */
  async updateSortOrder(orders: Array<{ id: string; sortOrder: number }>): Promise<void> {
    for (const { id, sortOrder } of orders) {
      const category = await this.findById(id);
      if (category) {
        category.sortOrder = sortOrder;
        category.updatedAt = new Date();
        await this.em.persist(category).flush();
      }
    }
  }
}
