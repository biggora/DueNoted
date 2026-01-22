import { Migration } from '@mikro-orm/migrations';

export class Migration20260122204421 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table \`auth_provider\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`slug\` text not null, \`name\` text not null, \`enabled\` integer not null default false, \`icon_url\` text null, \`client_id\` text not null, \`client_secret\` text not null, \`issuer_url\` text null, \`authorization_url\` text null, \`token_url\` text null, \`user_info_url\` text null, \`scopes\` text not null default 'openid profile email', primary key (\`id\`));`
    );
    this.addSql(
      `create unique index \`auth_provider_slug_unique\` on \`auth_provider\` (\`slug\`);`
    );

    this.addSql(
      `create table \`user_identity\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`user_id\` text not null, \`provider\` text not null, \`provider_id\` text not null, \`profile_data\` json null, constraint \`user_identity_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`user_identity_user_id_index\` on \`user_identity\` (\`user_id\`);`);
    this.addSql(
      `create unique index \`user_identity_provider_provider_id_unique\` on \`user_identity\` (\`provider\`, \`provider_id\`);`
    );
  }
}
