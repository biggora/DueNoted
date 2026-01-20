import { Migration } from '@mikro-orm/migrations';

export class Migration20260120073235 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`document\` add column \`is_active\` integer not null default true;`);
  }
}
