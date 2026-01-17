import { Migration } from '@mikro-orm/migrations';

export class Migration20260116193755 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`reminder\` drop column \`days_before\`;`);
    this.addSql(`alter table \`reminder\` drop column \`notify_via\`;`);
    this.addSql(`alter table \`reminder\` drop column \`is_enabled\`;`);

    this.addSql(`alter table \`reminder\` add column \`title\` text not null;`);
    this.addSql(`alter table \`reminder\` add column \`description\` text null;`);
    this.addSql(`alter table \`reminder\` add column \`due_date\` datetime not null;`);
    this.addSql(
      `alter table \`reminder\` add column \`priority\` text check (\`priority\` in ('low', 'medium', 'high')) not null default 'medium';`
    );
    this.addSql(
      `alter table \`reminder\` add column \`is_completed\` integer not null default false;`
    );
  }
}
