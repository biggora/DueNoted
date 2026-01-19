import { Migration } from '@mikro-orm/migrations';

export class Migration20260118215054 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`document\` add column \`url\` text null;`);
  }
}
