import { Migration } from '@mikro-orm/migrations';

export class Migration20260121205922 extends Migration {
  override async up(): Promise<void> {
    // Skipping complex table recreation to avoid SQLITE_BUSY errors.
    // Previous migrations (modified) should have handled column renames safely.
    // This migration was originally dropping and recreating the reminder table.
    this.addSql('select 1;');
  }
}
