import { Migration } from '@mikro-orm/migrations';

export class AddSubscriptionAmountUnknown extends Migration {
  override async up(): Promise<void> {
    this.addSql(`ALTER TABLE subscription ADD COLUMN amount_unknown INTEGER NOT NULL DEFAULT 0`);
  }

  override async down(): Promise<void> {
    this.addSql(`ALTER TABLE subscription DROP COLUMN amount_unknown`);
  }
}
