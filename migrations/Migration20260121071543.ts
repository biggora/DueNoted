import { Migration } from '@mikro-orm/migrations';

export class Migration20260121071543 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`category\` add column \`sort_order\` integer not null default 0;`);
  }
}
