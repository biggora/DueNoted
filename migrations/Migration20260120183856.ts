import { Migration } from '@mikro-orm/migrations';

export class Migration20260120183856 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table \`reminder\` rename column \`last_sent_at\` to \`last_reminder_sent_at\`;`
    );

    this.addSql(`alter table \`document\` add column \`last_reminder_sent_at\` datetime null;`);

    this.addSql(`alter table \`subscription\` add column \`last_reminder_sent_at\` datetime null;`);
  }
}
