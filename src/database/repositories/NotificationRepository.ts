import { EntityManager, FindOptions, Loaded } from '@mikro-orm/core';
import { BaseRepository } from '@/database/repositories/BaseRepository';
import { NotificationEntity } from '@/entities/Notification.entity';

/**
 * Notification-specific repository
 */
export class NotificationRepository extends BaseRepository<NotificationEntity> {
  constructor(em: EntityManager) {
    super(em);
  }

  getEntityName(): typeof NotificationEntity {
    return NotificationEntity;
  }

  /**
   * Find unread notifications for user
   */
  async findUnreadForUser(
    userId: string,
    options?: FindOptions<NotificationEntity>
  ): Promise<Loaded<NotificationEntity>[]> {
    return this.em.find(NotificationEntity, { user: userId, isRead: false }, options);
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    const notification = await this.findById(notificationId);
    if (notification) {
      notification.isRead = true;
      await this.save(notification);
    }
  }

  /**
   * Mark all notifications as read for user
   */
  async markAllAsReadForUser(userId: string): Promise<void> {
    const notifications = await this.find({ user: userId, isRead: false });
    for (const notification of notifications) {
      notification.isRead = true;
    }
    await this.saveMany(notifications);
  }
}
