import { EntityManager, FilterQuery, FindOptions, QueryOrder } from '@mikro-orm/core';
import {
  BaseRepository,
  PaginationParams,
  PaginatedResult,
} from '@/database/repositories/BaseRepository';
import { SubscriptionEntity } from '@/entities/Subscription.entity';

/**
 * Subscription-specific repository
 */
export class SubscriptionRepository extends BaseRepository<SubscriptionEntity> {
  constructor(em: EntityManager) {
    super(em);
  }

  getEntityName(): typeof SubscriptionEntity {
    return SubscriptionEntity;
  }

  /**
   * Find active subscriptions for user
   */
  async findActiveForUser(
    userId: string,
    options?: FindOptions<SubscriptionEntity>
  ): Promise<SubscriptionEntity[]> {
    return this.em.find(
      SubscriptionEntity,
      {
        user: userId,
        isActive: true,
        isArchived: false,
      },
      { populate: ['category'], ...options } as unknown as FindOptions<SubscriptionEntity>
    );
  }

  /**
   * Find subscriptions due soon (for reminders)
   */
  async findDueSoon(userId: string, daysAhead: number = 7): Promise<SubscriptionEntity[]> {
    const today = new Date();
    const future = new Date();
    future.setDate(future.getDate() + daysAhead);

    return this.em.find(
      SubscriptionEntity,
      {
        user: userId,
        isActive: true,
        isArchived: false,
        nextBillingDate: {
          $gte: today,
          $lte: future,
        },
      },
      { populate: ['user', 'category'] } as unknown as FindOptions<SubscriptionEntity>
    );
  }

  /**
   * Paginate subscriptions with filters
   */
  async paginateWithFilters(
    userId: string,
    pagination: PaginationParams,
    filters: {
      search?: string;
      categoryId?: string;
      status?: 'active' | 'inactive' | 'all';
      archived?: 'true' | 'false' | 'all';
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<PaginatedResult<SubscriptionEntity>> {
    const filter: FilterQuery<SubscriptionEntity> = { user: userId };

    if (filters.search) {
      filter.name = { $like: `%${filters.search}%` };
    }

    if (filters.categoryId) {
      filter.category = filters.categoryId;
    }

    if (filters.status === 'active') {
      filter.isActive = true;
    } else if (filters.status === 'inactive') {
      filter.isActive = false;
    }

    if (filters.archived === 'true') {
      filter.isArchived = true;
    } else if (filters.archived === 'false') {
      filter.isArchived = false;
    }

    return this.findAndCount(filter, pagination, {
      populate: ['category'],
      orderBy: {
        [filters.sortBy || 'nextBillingDate']:
          filters.sortOrder === 'asc' ? QueryOrder.ASC : QueryOrder.DESC,
      },
    } as unknown as FindOptions<SubscriptionEntity>);
  }

  /**
   * Get monthly spending summary
   */
  async getMonthlySpending(userId: string): Promise<number> {
    const subscriptions = await this.findActiveForUser(userId);

    // Calculate monthly cost based on billing cycle
    return subscriptions.reduce((total, sub) => {
      const monthlyAmount = this.convertToMonthly(sub.amount, sub.billingCycle);
      return total + monthlyAmount;
    }, 0);
  }

  /**
   * Convert billing cycle amount to monthly
   */
  private convertToMonthly(amount: number, cycle: string): number {
    switch (cycle) {
      case 'daily':
        return amount * 30;
      case 'weekly':
        return amount * 4.33; // Average weeks per month
      case 'monthly':
        return amount;
      case 'quarterly':
        return amount / 3;
      case 'semiannual':
        return amount / 6;
      case 'yearly':
        return amount / 12;
      default:
        return amount;
    }
  }
}
