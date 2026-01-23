import { Migration } from '@mikro-orm/migrations';

export class Migration20260119210012 extends Migration {
  override async up(): Promise<void> {
    const checkColumn = async (table: string, column: string) => {
      const res = await this.execute(`PRAGMA table_info(\`${table}\`);`);
      return res.some((row) => row.name === column);
    };

    // Reminder table
    const reminderHasNew = await checkColumn('reminder', 'reminder_lead_time');
    if (!reminderHasNew) {
      const reminderHasOld = await checkColumn('reminder', 'days_before');
      if (reminderHasOld) {
        this.addSql(
          `alter table \`reminder\` rename column \`days_before\` to \`reminder_lead_time\`;`
        );
      } else {
        this.addSql(`alter table \`reminder\` add column \`reminder_lead_time\` integer null;`);
      }
    }

    // Subscription table
    const subHasNew = await checkColumn('subscription', 'reminder_lead_time');
    if (!subHasNew) {
      const subHasOld = await checkColumn('subscription', 'reminder_days_before');
      if (subHasOld) {
        this.addSql(
          `alter table \`subscription\` rename column \`reminder_days_before\` to \`reminder_lead_time\`;`
        );
      } else {
        this.addSql(`alter table \`subscription\` add column \`reminder_lead_time\` integer null;`);
      }
    }
  }
}
