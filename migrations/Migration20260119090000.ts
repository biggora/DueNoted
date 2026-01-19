import { Migration } from '@mikro-orm/migrations';

export class Migration20260119090000 extends Migration {
  override async up(): Promise<void> {
    // Add reminder settings to document table
    this.addSql(`alter table \`document\` add column \`reminder_lead_time\` text null;`);
    this.addSql(`alter table \`document\` add column \`reminder_repeat\` text null;`);

    // Add reminder settings to subscription table
    this.addSql(`alter table \`subscription\` add column \`reminder_days_before\` integer null;`);
    this.addSql(`alter table \`subscription\` add column \`reminder_repeat\` text null;`);
  }

  override async down(): Promise<void> {
    // Remove reminder settings from document table
    this.addSql(`alter table \`document\` drop column \`reminder_lead_time\`;`);
    this.addSql(`alter table \`document\` drop column \`reminder_repeat\`;`);

    // Remove reminder settings from subscription table
    this.addSql(`alter table \`subscription\` drop column \`reminder_days_before\`;`);
    this.addSql(`alter table \`subscription\` drop column \`reminder_repeat\`;`);
  }
}
