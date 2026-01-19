import { Migration } from '@mikro-orm/migrations';

export class Migration20260119210012 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table \`reminder\` rename column \`days_before\` to \`reminder_lead_time\`;`
    );

    this.addSql(
      `alter table \`subscription\` rename column \`reminder_days_before\` to \`reminder_lead_time\`;`
    );
  }
}
