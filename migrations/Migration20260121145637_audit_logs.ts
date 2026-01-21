import { Migration } from '@mikro-orm/migrations';

export class Migration20260121145637_audit_logs extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table \`audit_log\` (\`id\` text not null, \`created_at\` datetime not null, \`updated_at\` datetime not null, \`user_id\` text null, \`user_email\` text null, \`user_role\` text null, \`action_type\` text check (\`action_type\` in ('admin', 'auth', 'security', 'data')) not null, \`action\` text check (\`action\` in ('user_created', 'user_updated', 'user_deleted', 'settings_updated', 'category_created', 'category_updated', 'category_deleted', 'login', 'logout', 'register', 'password_change', 'password_reset_request', 'password_reset_complete', 'login_failed', 'unauthorized_access', 'rate_limit_exceeded', 'token_refreshed', 'token_invalidated', 'subscription_created', 'subscription_updated', 'subscription_deleted', 'document_created', 'document_updated', 'document_deleted')) not null, \`status\` text check (\`status\` in ('success', 'failure', 'partial')) not null default 'success', \`entity_type\` text null, \`entity_id\` text null, \`ip_address\` text null, \`user_agent\` text null, \`description\` text not null, \`metadata\` json null, \`error_message\` text null, \`session_id\` text null, constraint \`audit_log_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on delete set null on update cascade, primary key (\`id\`));`
    );
    this.addSql(`create index \`audit_log_user_id_index\` on \`audit_log\` (\`user_id\`);`);
    this.addSql(`create index \`audit_log_created_at_index\` on \`audit_log\` (\`created_at\`);`);
    this.addSql(
      `create index \`audit_log_action_type_action_index\` on \`audit_log\` (\`action_type\`, \`action\`);`
    );
    this.addSql(
      `create index \`audit_log_user_id_action_type_action_index\` on \`audit_log\` (\`user_id\`, \`action_type\`, \`action\`);`
    );
  }
}
