import { NotFoundError } from '@/lib/errors';
import { ReminderEntity } from '@/entities/Reminder.entity';
import { BaseService } from '@/database/services/BaseService';
import { PaginationParams, RepositoryFactory } from '@/database';

/**
 * Reminder business logic
 */
export class ReminderService extends BaseService {
  /**
   * Get reminder by ID
   */
  async getReminderById(
    id: string,
    userId: string,
    repos?: RepositoryFactory
  ): Promise<ReminderEntity> {
    const activeRepos = repos || (await this.getRepositories());
    // @ts-expect-error - populate type compatibility with MikroORM
    const reminder = await activeRepos.reminder.findById(id, { populate: ['user'] });

    if (!reminder) {
      throw new NotFoundError('Reminder not found');
    }

    // Verify ownership
    if (reminder.user.id !== userId) {
      throw new NotFoundError('Reminder not found');
    }

    return reminder;
  }

  /**
   * List reminders
   */
  async listReminders(
    userId: string,
    pagination: PaginationParams
  ): Promise<{
    data: ReminderEntity[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      pages: number;
    };
  }> {
    const repos = await this.getRepositories();
    const filter = { user: userId };

    return await repos.reminder.findAndCount(filter, pagination, {
      orderBy: { dueDate: 'ASC' },
    });
  }

  // Additional methods can be added as needed
}
