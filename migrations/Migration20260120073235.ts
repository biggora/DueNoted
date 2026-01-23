import { Migration } from '@mikro-orm/migrations';

export class Migration20260120073235 extends Migration {
  override async up(): Promise<void> {
    const checkColumn = async (table: string, column: string) => {
      const res = await this.execute(`PRAGMA table_info(\`${table}\`);`);
      return res.some((row) => row.name === column);
    };

    const hasColumn = await checkColumn('document', 'is_active');
    if (!hasColumn) {
      this.addSql(
        `alter table \`document\` add column \`is_active\` integer not null default true;`
      );
    }
  }
}
