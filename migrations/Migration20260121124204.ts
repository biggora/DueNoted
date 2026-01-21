import { Migration } from '@mikro-orm/migrations';

export class Migration20260121124204 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table \`refresh_token\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`token_hash\` text not null, \`user_id\` text not null, \`expires_at\` datetime not null, \`revoked\` integer not null default false, \`replaced_by_token_hash\` text null, constraint \`refresh_token_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`refresh_token_user_id_index\` on \`refresh_token\` (\`user_id\`);`);
  }
}
