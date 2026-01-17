import { Migration } from '@mikro-orm/migrations';

export class Migration20260116221220 extends Migration {
  override async up(): Promise<void> {
    // this.addSql(`create table \`password_reset_token\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`token\` text not null, \`expires_at\` datetime not null, \`used\` integer not null default false, \`user_id\` text not null, constraint \`password_reset_token_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, primary key (\`id\`));`);
    // this.addSql(`create index \`password_reset_token_user_id_index\` on \`password_reset_token\` (\`user_id\`);`);

    // this.addSql(`alter table \`user\` add column \`default_reminder_days\` json null;`);

    // this.addSql(`alter table \`reminder\` add column \`notify_via\` text check (\`notify_via\` in ('app', 'email', 'webhook')) not null default 'app';`);
    // this.addSql(`alter table \`reminder\` add column \`is_enabled\` integer not null default true;`);
    this.addSql(`alter table \`reminder\` add column \`webhook_url\` text null;`);
    // this.addSql(`alter table \`reminder\` add column \`days_before\` integer null;`);

    // this.addSql(`alter table \`subscription\` add column \`is_archived\` integer not null default false;`);
    // this.addSql(`alter table \`subscription\` add column \`archived_at\` datetime null;`);
  }
}
