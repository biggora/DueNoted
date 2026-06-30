import { EntityManager, FindOptions } from '@mikro-orm/core';
import { BaseRepository } from '@/database/repositories/BaseRepository';
import { DocumentEntity } from '@/entities/Document.entity';

/**
 * Document-specific repository
 */
export class DocumentRepository extends BaseRepository<DocumentEntity> {
  constructor(em: EntityManager) {
    super(em);
  }

  getEntityName(): typeof DocumentEntity {
    return DocumentEntity;
  }

  /**
   * Find documents by user
   */
  async findByUser(
    userId: string,
    options?: FindOptions<DocumentEntity>
  ): Promise<DocumentEntity[]> {
    return this.em.find(DocumentEntity, { user: userId }, options);
  }

  /**
   * Find documents expiring soon
   */
  async findExpiringSoon(userId: string, daysAhead: number = 30): Promise<DocumentEntity[]> {
    const today = new Date();
    const future = new Date();
    future.setDate(future.getDate() + daysAhead);

    return this.em.find(
      DocumentEntity,
      {
        user: userId,
        isActive: true,
        expiryDate: {
          $gte: today,
          $lte: future,
        },
      },
      { populate: ['user'] }
    );
  }
}
