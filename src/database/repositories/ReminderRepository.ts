import { EntityManager, FindOptions } from '@mikro-orm/core';
import { BaseRepository } from '@/database/repositories/BaseRepository';
import { ReminderEntity } from '@/entities/Reminder.entity';

/**
 * Reminder-specific repository
 */
export class ReminderRepository extends BaseRepository<ReminderEntity> {
  constructor(em: EntityManager) {
    super(em);
  }

  getEntityName(): typeof ReminderEntity {
    return ReminderEntity;
  }

  /**
   * Find active reminders for user
   */
  async findActiveForUser(
    userId: string,
    options?: FindOptions<ReminderEntity>
  ): Promise<ReminderEntity[]> {
    return this.em.find(ReminderEntity, { user: userId, isActive: true }, options);
  }

  /**
   * Find due reminders
   */
  async findDue(options?: FindOptions<ReminderEntity>): Promise<ReminderEntity[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return this.em.find(ReminderEntity, { isActive: true, dueDate: { $lte: today } }, options);
  }

  /**
   * Find reminders by entity type
   */
  async findByEntityType(
    entityType: string,
    entityId: string,
    options?: FindOptions<ReminderEntity>
  ): Promise<ReminderEntity[]> {
    // @ts-expect-error - entityType type compatibility
    return this.em.find(ReminderEntity, { entityType, entityId, isActive: true }, options);
  }
}
