import { Migration } from '@mikro-orm/migrations';

export class Migration20260119100000 extends Migration {
  override async up(): Promise<void> {
    // Add lead_time and repeat fields to reminder table
    this.addSql(`alter table \`reminder\` add column \`lead_time\` text null;`);
    this.addSql(`alter table \`reminder\` add column \`repeat\` text null;`);
  }

  override async down(): Promise<void> {
    // Remove lead_time and repeat fields from reminder table
    this.addSql(`alter table \`reminder\` drop column \`lead_time\`;`);
    this.addSql(`alter table \`reminder\` drop column \`repeat\`;`);
  }
}
