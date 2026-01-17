import { Migration } from '@mikro-orm/migrations';

export class Migration20260116185128 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table \`setting\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`key\` text not null, \`value\` text not null, \`description\` text null, primary key (\`id\`));`
    );
    this.addSql(`create unique index \`setting_key_unique\` on \`setting\` (\`key\`);`);

    this.addSql(
      `create table \`user\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`email\` text not null, \`password_hash\` text not null, \`name\` text not null, \`role\` text check (\`role\` in ('user', 'admin')) not null default 'user', \`locale\` text not null default 'ru', \`theme\` text not null default 'system', \`currency\` text not null default 'USD', primary key (\`id\`));`
    );
    this.addSql(`create unique index \`user_email_unique\` on \`user\` (\`email\`);`);

    this.addSql(
      `create table \`reminder\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`entity_type\` text not null, \`entity_id\` text not null, \`user_id\` text not null, \`days_before\` integer not null, \`notify_via\` text check (\`notify_via\` in ('app', 'email', 'webhook')) not null default 'app', \`is_enabled\` integer not null default true, \`last_sent_at\` datetime null, constraint \`reminder_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`reminder_user_id_index\` on \`reminder\` (\`user_id\`);`);

    this.addSql(
      `create table \`notification\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`user_id\` text not null, \`reminder_id\` text null, \`title\` text not null, \`message\` text not null, \`type\` text check (\`type\` in ('info', 'warning', 'danger')) not null default 'info', \`is_read\` integer not null default false, constraint \`notification_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, constraint \`notification_reminder_id_foreign\` foreign key(\`reminder_id\`) references \`reminder\`(\`id\`) on delete set null on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`notification_user_id_index\` on \`notification\` (\`user_id\`);`);
    this.addSql(
      `create index \`notification_reminder_id_index\` on \`notification\` (\`reminder_id\`);`
    );

    this.addSql(
      `create table \`document\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`user_id\` text not null, \`name\` text not null, \`type\` text not null, \`custom_type\` text null, \`document_number\` text null, \`issue_date\` datetime null, \`expiry_date\` datetime not null, \`issuing_authority\` text null, \`notes\` text null, constraint \`document_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`document_user_id_index\` on \`document\` (\`user_id\`);`);

    this.addSql(
      `create table \`category\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`name\` text not null, \`color\` text not null, \`icon\` text null, \`is_system\` integer not null, \`user_id\` text null, constraint \`category_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on delete set null on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`category_user_id_index\` on \`category\` (\`user_id\`);`);

    this.addSql(
      `create table \`subscription\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`user_id\` text not null, \`category_id\` text null, \`name\` text not null, \`description\` text null, \`amount\` numeric(10,2) not null, \`currency\` text not null, \`billing_cycle\` text not null, \`start_date\` datetime not null, \`next_billing_date\` datetime not null, \`is_active\` integer not null default true, \`url\` text null, \`notes\` text null, constraint \`subscription_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, constraint \`subscription_category_id_foreign\` foreign key(\`category_id\`) references \`category\`(\`id\`) on delete set null on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`subscription_user_id_index\` on \`subscription\` (\`user_id\`);`);
    this.addSql(
      `create index \`subscription_category_id_index\` on \`subscription\` (\`category_id\`);`
    );
  }
}
