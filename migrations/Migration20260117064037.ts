import { Migration } from '@mikro-orm/migrations';

export class Migration20260117064037 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table \`document_type\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`name\` text not null, \`user_id\` text null, \`is_system\` integer not null default false, constraint \`document_type_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on delete set null on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`document_type_user_id_index\` on \`document_type\` (\`user_id\`);`);
  }
}
