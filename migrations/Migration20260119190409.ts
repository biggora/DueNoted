import { Migration } from '@mikro-orm/migrations';

export class Migration20260119190409 extends Migration {
  override async up(): Promise<void> {
    this.addSql('alter table `user` add column `default_subscription_reminder` json null;');
    this.addSql('alter table `user` add column `default_document_reminder` json null;');
  }

  override async down(): Promise<void> {
    this.addSql('alter table `user` drop column `default_subscription_reminder`;');
    this.addSql('alter table `user` drop column `default_document_reminder`;');
  }
}
