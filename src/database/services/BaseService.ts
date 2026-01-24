import { DatabaseContainer } from '@/database/DatabaseContainer';
import { RepositoryFactory } from '@/database/repositories';

/**
 * Base service with common operations
 */
export abstract class BaseService {
  protected db: DatabaseContainer;

  constructor(db?: DatabaseContainer) {
    this.db = db || DatabaseContainer.getInstance();
  }

  /**
   * Get repositories for current request
   */
  protected async getRepositories(): Promise<RepositoryFactory> {
    const em = await this.db.getEntityManager();
    return new RepositoryFactory(em);
  }

  /**
   * Execute operation within transaction
   */
  protected async transaction<T>(callback: (repos: RepositoryFactory) => Promise<T>): Promise<T> {
    return this.db.transaction(async (em) => {
      const repos = new RepositoryFactory(em);
      return callback(repos);
    });
  }
}
