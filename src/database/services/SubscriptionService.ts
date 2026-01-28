import { ForbiddenError, NotFoundError } from '@/lib/errors';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { NotifyVia, ReminderEntity, ReminderPriority } from '@/entities/Reminder.entity';
import { BaseService } from '@/database/services/BaseService';
import { PaginationParams, RepositoryFactory } from '@/database';
import { calculateNextBillingDate } from '@/lib/billing';
import { subDays, addDays } from 'date-fns';

/**
 * Subscription business logic
 */
export class SubscriptionService extends BaseService {
  /**
   * Get subscription by ID
   */
  async getSubscriptionById(
    id: string,
    userId: string,
    repos?: RepositoryFactory
  ): Promise<SubscriptionEntity> {
    const activeRepos = repos || (await this.getRepositories());
    const subscription = await activeRepos.subscription.findById(id, {
      populate: ['user'] as never,
    });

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
      billingCycle: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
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

    return await repos.subscription.update(subscription, data as Partial<SubscriptionEntity>);
  }

  /**
   * Archive subscription
   */
  async archiveSubscription(id: string, userId: string): Promise<SubscriptionEntity> {
    const repos = await this.getRepositories();

    const subscription = await this.getSubscriptionById(id, userId);

    return await repos.subscription.update(subscription, {
      isArchived: true,
      archivedAt: new Date(),
      isActive: false,
    } as Partial<SubscriptionEntity>);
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

  /**
   * Mark subscription as paid and schedule next billing date
   */
  async markAsPaid(id: string, userId: string): Promise<SubscriptionEntity> {
    return this.transaction(async (repos) => {
      const subscription = await this.getSubscriptionById(id, userId, repos);

      // Calculate next billing date based on current nextBillingDate
      // We start from nextBillingDate + 1 day to ensure we get the next one in the cycle
      const nextBillingDate = calculateNextBillingDate(
        subscription.nextBillingDate,
        subscription.billingCycle,
        addDays(subscription.nextBillingDate, 1)
      );

      // Update subscription
      const updatedSubscription = await repos.subscription.update(subscription, {
        nextBillingDate,
        lastReminderSentAt: undefined, // Reset reminder flag for new cycle
      } as Partial<SubscriptionEntity>);

      // Update associated reminders if any
      const reminders = await repos.reminder.find({
        entityType: 'subscription',
        entityId: id,
        user: userId,
      });

      for (const reminder of reminders) {
        if (subscription.reminderLeadTime) {
          const dueDate = subDays(nextBillingDate, subscription.reminderLeadTime);
          await repos.reminder.update(reminder, {
            dueDate,
            isCompleted: false, // Ensure it's ready for the new cycle
          } as Partial<ReminderEntity>);
        }
      }

      return updatedSubscription;
    });
  }
}
