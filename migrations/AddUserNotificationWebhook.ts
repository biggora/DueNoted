import { Migration } from '@mikro-orm/migrations';

export class AddUserNotificationWebhook extends Migration {
  override async up(): Promise<void> {
    this.addSql(`ALTER TABLE user ADD COLUMN notification_webhook JSON`);
  }

  override async down(): Promise<void> {
    this.addSql(`ALTER TABLE user DROP COLUMN notification_webhook`);
  }
}
