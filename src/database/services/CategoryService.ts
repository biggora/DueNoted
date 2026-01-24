import { NotFoundError } from '@/lib/errors';
import { CategoryEntity } from '@/entities/Category.entity';
import { BaseService } from '@/database/services/BaseService';

/**
 * Category business logic
 */
export class CategoryService extends BaseService {
  /**
   * Get category by ID
   */
  async getCategoryById(id: string, userId: string): Promise<CategoryEntity> {
    const repos = await this.getRepositories();
    const category = await repos.category.findById(id);

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    // Verify ownership or system category
    if (category.user?.id !== userId && !category.isSystem) {
      throw new NotFoundError('Category not found');
    }

    return category;
  }

  /**
   * List categories for user
   */
  async listCategories(userId: string): Promise<CategoryEntity[]> {
    const repos = await this.getRepositories();
    return repos.category.findByUser(userId);
  }

  // Additional methods can be added as needed
}
