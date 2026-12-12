import { Migration } from '@mikro-orm/migrations';

export class AddUserNotificationWebhooks extends Migration {
  override async up(): Promise<void> {
    this.addSql(`ALTER TABLE user ADD COLUMN notification_webhooks JSON`);
  }

  override async down(): Promise<void> {
    this.addSql(`ALTER TABLE user DROP COLUMN notification_webhooks`);
  }
}
