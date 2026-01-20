import { Migration } from '@mikro-orm/migrations';

export class Migration20260120074222 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table \`reminder\` rename column \`is_enabled\` to \`is_active\`;`);
  }
}
