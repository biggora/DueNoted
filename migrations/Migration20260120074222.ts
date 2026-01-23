import { Migration } from '@mikro-orm/migrations';

export class Migration20260120074222 extends Migration {
  override async up(): Promise<void> {
    const checkColumn = async (table: string, column: string) => {
      const res = await this.execute(`PRAGMA table_info(\`${table}\`);`);
      return res.some((row) => row.name === column);
    };

    const hasNew = await checkColumn('reminder', 'is_active');
    if (!hasNew) {
      const hasOld = await checkColumn('reminder', 'is_enabled');
      if (hasOld) {
        this.addSql(`alter table \`reminder\` rename column \`is_enabled\` to \`is_active\`;`);
      }
    }
  }
}
