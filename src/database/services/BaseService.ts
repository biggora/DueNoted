import { DatabaseContainer } from '@/database/DatabaseContainer';
import { RepositoryFactory } from '@/database/repositories';

/**
 * Base service with common operations
 */
export abstract class BaseService {
  protected db: DatabaseContainer;
  protected repositories?: RepositoryFactory;

  constructor(db?: DatabaseContainer, repositories?: RepositoryFactory) {
    this.db = db || DatabaseContainer.getInstance();
    this.repositories = repositories;
  }

  /**
   * Get repositories for current request
   */
  protected async getRepositories(): Promise<RepositoryFactory> {
    if (this.repositories) {
      return this.repositories;
    }
    const em = await this.db.getEntityManager();
    return new RepositoryFactory(em);
  }

  /**
   * Execute operation within transaction
   */
  protected async transaction<T>(callback: (repos: RepositoryFactory) => Promise<T>): Promise<T> {
    // If we already have transactional repositories, reuse them
    if (this.repositories) {
      return callback(this.repositories);
    }

    return this.db.transaction(async (em) => {
      const repos = new RepositoryFactory(em);
      return callback(repos);
    });
  }
}
