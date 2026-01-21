import { Migration } from '@mikro-orm/migrations';

export class Migration20260121205922 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`pragma foreign_keys = off;`);

    // Fix Reminder table
    this.addSql(
      `create table \`reminder_temp\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`is_active\` integer not null default true, \`user_id\` text not null, \`title\` text not null, \`description\` text null, \`due_date\` datetime not null, \`priority\` text check (\`priority\` in ('low', 'medium', 'high')) not null default 'medium', \`is_completed\` integer not null default false, \`entity_type\` text null, \`entity_id\` text null, \`last_reminder_sent_at\` datetime null, \`notify_via\` text check (\`notify_via\` in ('app', 'email', 'webhook')) not null default 'app', \`webhook_url\` text null, \`reminder_lead_time\` integer null, \`reminder_repeat\` text null, constraint \`reminder_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, primary key (\`id\`));`
    );

    this.addSql(
      `insert into \`reminder_temp\` select \`id\`, \`created_at\`, \`updated_at\`, \`is_active\`, \`user_id\`, \`title\`, \`description\`, \`due_date\`, \`priority\`, \`is_completed\`, \`entity_type\`, \`entity_id\`, \`last_reminder_sent_at\`, \`notify_via\`, \`webhook_url\`, \`reminder_lead_time\`, \`reminder_repeat\` from \`reminder\`;`
    );

    this.addSql(`drop table \`reminder\`;`);
    this.addSql(`alter table \`reminder_temp\` rename to \`reminder\`;`);
    this.addSql(`create index \`reminder_user_id_index\` on \`reminder\` (\`user_id\`);`);

    this.addSql(`pragma foreign_keys = on;`);
  }

  override isTransactional(): boolean {
    return false;
  }
}
