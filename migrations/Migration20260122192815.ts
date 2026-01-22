import { Migration } from '@mikro-orm/migrations';

export class Migration20260122192815 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table \`api_key\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`name\` text not null, \`prefix\` text not null, \`key_hash\` text not null, \`permission\` text check (\`permission\` in ('read-only', 'sync', 'full-access')) not null default 'read-only', \`last_used_at\` datetime null, \`expires_at\` datetime null, \`user_id\` text not null, constraint \`api_key_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`api_key_user_id_index\` on \`api_key\` (\`user_id\`);`);
  }
}
