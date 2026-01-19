import { Migration } from '@mikro-orm/migrations';

export class Migration20260119211053 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`reminder\` drop column \`lead_time\`;`);

    this.addSql(`alter table \`reminder\` rename column \`repeat\` to \`reminder_repeat\`;`);
  }
}
