import { Migration } from '@mikro-orm/migrations';

export class Migration20260122202704 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`user\` add column \`google_id\` text null;`);
    this.addSql(`alter table \`user\` add column \`github_id\` text null;`);
    this.addSql(`alter table \`user\` add column \`avatar_url\` text null;`);
    this.addSql(`create unique index \`user_google_id_unique\` on \`user\` (\`google_id\`);`);
    this.addSql(`create unique index \`user_github_id_unique\` on \`user\` (\`github_id\`);`);
  }
}
