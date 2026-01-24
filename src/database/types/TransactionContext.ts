import { EntityManager } from '@mikro-orm/core';

/**
 * Transaction context for managing database transactions
 */
export interface TransactionContext {
  /**
   * Get the EntityManager for this transaction
   */
  getEntityManager(): EntityManager;

  /**
   * Check if we're currently in a transaction
   */
  isInTransaction(): boolean;

  /**
   * Commit the transaction
   */
  commit(): Promise<void>;

  /**
   * Rollback the transaction
   */
  rollback(): Promise<void>;

  /**
   * Execute callback within transaction
   */
  runInTransaction<T>(callback: (em: EntityManager) => Promise<T>): Promise<T>;
}

/**
 * Unit of Work pattern for managing multiple operations
 */
export interface UnitOfWork {
  /**
   * Begin a new transaction
   */
  begin(): Promise<TransactionContext>;

  /**
   * Execute callback within transaction
   */
  execute<T>(callback: (em: EntityManager) => Promise<T>): Promise<T>;

  /**
   * Commit all changes
   */
  commit(): Promise<void>;

  /**
   * Rollback all changes
   */
  rollback(): Promise<void>;
}
