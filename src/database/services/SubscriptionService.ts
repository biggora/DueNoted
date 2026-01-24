import { NotFoundError, ForbiddenError } from '@/lib/errors';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { ReminderEntity, ReminderPriority, NotifyVia } from '@/entities/Reminder.entity';
import { BaseService } from '@/database/services/BaseService';
import { PaginationParams } from '@/database';
import { calculateNextBillingDate } from '@/lib/billing';
import { subDays } from 'date-fns';

/**
 * Subscription business logic
 */
export class SubscriptionService extends BaseService {
  /**
   * Get subscription by ID
   */
  async getSubscriptionById(id: string, userId: string): Promise<SubscriptionEntity> {
    const repos = await this.getRepositories();
    // @ts-expect-error - populate type compatibility with MikroORM
    const subscription = await repos.subscription.findById(id, { populate: ['user'] });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    // Verify ownership
    if (subscription.user.id !== userId) {
      throw new ForbiddenError('Access denied');
    }

    return subscription;
  }

  /**
   * Create subscription
   */
  async createSubscription(
    userId: string,
    data: {
      name: string;
      amount: number;
      currency: string;
      billingCycle: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
      startDate: Date;
      categoryId?: string;
      description?: string;
      url?: string;
      notes?: string;
      reminderLeadTime?: number;
      reminderRepeat?: string;
    }
  ): Promise<SubscriptionEntity> {
    return this.transaction(async (repos) => {
      // Calculate the next billing date
      const nextBillingDate = calculateNextBillingDate(data.startDate, data.billingCycle);

      // Create subscription
      const subscription = repos.subscription.create({
        ...data,
        user: userId,
        category: data.categoryId,
        nextBillingDate,
        isActive: true,
        isArchived: false,
      } as unknown as Partial<SubscriptionEntity>);

      await repos.subscription.save(subscription);

      // Create reminder if specified
      if (data.reminderLeadTime) {
        const daysBefore = data.reminderLeadTime;
        const dueDate = subDays(nextBillingDate, daysBefore);

        if (dueDate > new Date()) {
          const reminder = repos.reminder.create({
            user: userId,
            title: `${data.name} - reminder before billing`,
            dueDate,
            priority:
              daysBefore <= 3
                ? ReminderPriority.HIGH
                : daysBefore <= 7
                  ? ReminderPriority.MEDIUM
                  : ReminderPriority.LOW,
            entityType: 'subscription',
            entityId: subscription.id,
            notifyVia: NotifyVia.APP,
            isActive: true,
            reminderLeadTime: daysBefore,
            reminderRepeat: data.reminderRepeat,
          } as unknown as Partial<ReminderEntity>);

          await repos.reminder.save(reminder);
        }
      }

      return subscription;
    });
  }

  /**
   * Update subscription
   */
  async updateSubscription(
    id: string,
    userId: string,
    data: Partial<
      Pick<
        SubscriptionEntity,
        | 'name'
        | 'amount'
        | 'currency'
        | 'billingCycle'
        | 'startDate'
        | 'isActive'
        | 'url'
        | 'notes'
        | 'reminderLeadTime'
        | 'reminderRepeat'
      >
    >
  ): Promise<SubscriptionEntity> {
    const repos = await this.getRepositories();

    const subscription = await this.getSubscriptionById(id, userId);

    // Recalculate next billing date if billing cycle or start date changed
    if (data.billingCycle || data.startDate) {
      const billingCycle = data.billingCycle || subscription.billingCycle;
      const startDate = data.startDate || subscription.startDate;
      (data as Partial<SubscriptionEntity>).nextBillingDate = calculateNextBillingDate(
        startDate,
        billingCycle
      );
    }

    const updated = await repos.subscription.update(
      subscription,
      data as Partial<SubscriptionEntity>
    );
    return updated;
  }

  /**
   * Archive subscription
   */
  async archiveSubscription(id: string, userId: string): Promise<SubscriptionEntity> {
    const repos = await this.getRepositories();

    const subscription = await this.getSubscriptionById(id, userId);

    const updated = await repos.subscription.update(subscription, {
      isArchived: true,
      archivedAt: new Date(),
      isActive: false,
    } as Partial<SubscriptionEntity>);

    return updated;
  }

  /**
   * List subscriptions with filters
   */
  async listSubscriptions(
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
  ): Promise<{
    data: SubscriptionEntity[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      pages: number;
    };
  }> {
    const repos = await this.getRepositories();
    return repos.subscription.paginateWithFilters(userId, pagination, filters);
  }

  /**
   * Get monthly spending
   */
  async getMonthlySpending(userId: string): Promise<number> {
    const repos = await this.getRepositories();
    return repos.subscription.getMonthlySpending(userId);
  }
}
