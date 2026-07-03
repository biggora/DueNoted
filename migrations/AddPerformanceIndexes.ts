import { Migration } from '@mikro-orm/migrations';

/**
 * Add indexes for hot query columns and token lookups.
 *
 * - refresh_token(token_hash) / password_reset_token(token): token verification lookups.
 * - subscription(user_id, next_billing_date) / document(user_id, expiry_date) /
 *   reminder(user_id, due_date): user-scoped listings and cron scans ordered by date.
 *
 * Uses `CREATE INDEX IF NOT EXISTS` so the migration is idempotent and portable
 * across SQLite, PostgreSQL, and MySQL 8+.
 */
export class AddPerformanceIndexes extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `CREATE INDEX IF NOT EXISTS refresh_token_token_hash_index ON refresh_token (token_hash)`
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS password_reset_token_token_index ON password_reset_token (token)`
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS subscription_user_id_next_billing_date_index ON subscription (user_id, next_billing_date)`
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS document_user_id_expiry_date_index ON document (user_id, expiry_date)`
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS reminder_user_id_due_date_index ON reminder (user_id, due_date)`
    );
  }

  override async down(): Promise<void> {
    this.addSql(`DROP INDEX IF EXISTS reminder_user_id_due_date_index`);
    this.addSql(`DROP INDEX IF EXISTS document_user_id_expiry_date_index`);
    this.addSql(`DROP INDEX IF EXISTS subscription_user_id_next_billing_date_index`);
    this.addSql(`DROP INDEX IF EXISTS password_reset_token_token_index`);
    this.addSql(`DROP INDEX IF EXISTS refresh_token_token_hash_index`);
  }
}
