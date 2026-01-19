import { Migration } from '@mikro-orm/migrations';

export class Migration20260119190409 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`user\` add column \`default_subscription_reminder\` json null;`);
    this.addSql(`alter table \`user\` add column \`default_document_reminder\` json null;`);

    this.addSql(
      `alter table \`reminder\` add column \`lead_time\` text check (\`lead_time\` in ('1d', '2d', '3d', '4d', '5d', '6d', '7d', '8d', '9d', '10d', '1w', '2w', '3w', '1m', '2m', '3m', '4m', '5m', '6m')) null;`
    );
    this.addSql(
      `alter table \`reminder\` add column \`repeat\` text check (\`repeat\` in ('none', 'once_daily', 'twice_daily', 'daily', 'weekly', 'monthly')) null;`
    );

    this.addSql(`alter table \`document\` add column \`reminder_lead_time\` text null;`);
    this.addSql(`alter table \`document\` add column \`reminder_repeat\` text null;`);

    this.addSql(`alter table \`subscription\` add column \`reminder_days_before\` integer null;`);
    this.addSql(`alter table \`subscription\` add column \`reminder_repeat\` text null;`);
  }
}
