import { NotFoundError } from '@/lib/errors';
import { NotificationEntity } from '@/entities/Notification.entity';
import { BaseService } from '@/database/services/BaseService';

/**
 * Notification business logic
 */
export class NotificationService extends BaseService {
  /**
   * Get notification by ID
   */
  async getNotificationById(id: string, userId: string): Promise<NotificationEntity> {
    const repos = await this.getRepositories();
    // @ts-expect-error - populate type compatibility with MikroORM
    const notification = await repos.notification.findById(id, { populate: ['user'] });

    if (!notification) {
      throw new NotFoundError('Notification not found');
    }

    // Verify ownership
    if (notification.user.id !== userId) {
      throw new NotFoundError('Notification not found');
    }

    return notification;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(id: string, userId: string): Promise<void> {
    await this.getNotificationById(id, userId);
    const repos = await this.getRepositories();
    await repos.notification.markAsRead(id);
  }

  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(userId: string): Promise<void> {
    const repos = await this.getRepositories();
    await repos.notification.markAllAsReadForUser(userId);
  }

  // Additional methods can be added as needed
}
