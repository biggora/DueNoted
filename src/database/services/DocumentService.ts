import { NotFoundError } from '@/lib/errors';
import { DocumentEntity } from '@/entities/Document.entity';
import { BaseService } from '@/database/services/BaseService';
import { PaginationParams } from '@/database/repositories/BaseRepository';

/**
 * Document business logic
 */
export class DocumentService extends BaseService {
  /**
   * Get document by ID
   */
  async getDocumentById(id: string, userId: string): Promise<DocumentEntity> {
    const repos = await this.getRepositories();
    // @ts-expect-error - populate type compatibility with MikroORM
    const document = await repos.document.findById(id, { populate: ['user'] });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    // Verify ownership
    if (document.user.id !== userId) {
      throw new NotFoundError('Document not found');
    }

    return document;
  }

  /**
   * List documents
   */
  async listDocuments(
    userId: string,
    pagination: PaginationParams
  ): Promise<{
    data: DocumentEntity[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      pages: number;
    };
  }> {
    const repos = await this.getRepositories();
    const filter = { user: userId };

    const result = await repos.document.findAndCount(filter, pagination, {
      orderBy: { expiryDate: 'ASC' },
    });

    return result;
  }

  // Additional methods can be added as needed
}
