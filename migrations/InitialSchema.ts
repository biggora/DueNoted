import { Migration } from '@mikro-orm/migrations';

/**
 * Initial Schema Migration
 *
 * This migration combines all previous incremental migrations into a single
 * initialization file. Since the app is still under development, this approach
 * simplifies database setup by creating the latest schema state directly.
 *
 * Combined from:
 * - Migration20260116185128 (Initial tables)
 * - Migration20260116193755 (Reminder refactoring)
 * - Migration20260116221220 (Reminder webhook URL)
 * - Migration20260117064037 (Document types)
 * - Migration20260118215054 (Document URL)
 * - Migration20260119090000 (Reminder fields on documents/subscriptions)
 * - Migration20260119100000 (Reminder lead_time/repeat)
 * - Migration20260119110000 (Settings seeding)
 * - Migration20260119190409 (User default reminders)
 * - Migration20260119210012 (Column renames)
 * - Migration20260119211053 (Reminder cleanup)
 * - Migration20260120073235 (Document is_active)
 * - Migration20260120074222 (Reminder is_active)
 * - Migration20260120183856 (Last reminder sent fields)
 * - Migration20260121071543 (Category sort_order)
 * - Migration20260121124204 (Refresh tokens)
 * - Migration20260121145637 (Audit logs)
 * - Migration20260122192815 (API keys)
 * - Migration20260122202704 (OAuth fields on user)
 * - Migration20260122204421 (Auth providers and user identities)
 * - PasswordResetToken (Entity exists but was never migrated)
 */
export class InitialSchema extends Migration {
  override async up(): Promise<void> {
    // ============================================================================
    // TABLE: password_reset_token
    // ============================================================================
    this.addSql(`
      create table \`password_reset_token\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`token\` text not null,
        \`expires_at\` datetime not null,
        \`used\` integer not null default false,
        \`user_id\` text not null,
        constraint \`password_reset_token_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(
      `create index \`password_reset_token_user_id_index\` on \`password_reset_token\` (\`user_id\`);`
    );

    // ============================================================================
    // TABLE: user
    // ============================================================================
    this.addSql(`
      create table \`user\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`email\` text not null,
        \`password_hash\` text not null,
        \`name\` text not null,
        \`role\` text check (\`role\` in ('user', 'admin')) not null default 'user',
        \`locale\` text not null default 'en',
        \`theme\` text not null default 'system',
        \`currency\` text not null default 'USD',
        \`default_reminder_days\` json null,
        \`default_subscription_reminder\` json null,
        \`default_document_reminder\` json null,
        \`google_id\` text null,
        \`github_id\` text null,
        \`avatar_url\` text null,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create unique index \`user_email_unique\` on \`user\` (\`email\`);`);
    this.addSql(`create unique index \`user_google_id_unique\` on \`user\` (\`google_id\`);`);
    this.addSql(`create unique index \`user_github_id_unique\` on \`user\` (\`github_id\`);`);

    // ============================================================================
    // TABLE: category
    // ============================================================================
    this.addSql(`
      create table \`category\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`name\` text not null,
        \`color\` text not null,
        \`icon\` text null,
        \`is_system\` integer not null,
        \`sort_order\` integer not null default 0,
        \`user_id\` text null,
        constraint \`category_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on delete set null on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`category_user_id_index\` on \`category\` (\`user_id\`);`);

    // ============================================================================
    // TABLE: subscription
    // ============================================================================
    this.addSql(`
      create table \`subscription\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`user_id\` text not null,
        \`category_id\` text null,
        \`name\` text not null,
        \`description\` text null,
        \`amount\` numeric(10,2) not null,
        \`currency\` text not null,
        \`billing_cycle\` text not null,
        \`start_date\` datetime not null,
        \`next_billing_date\` datetime not null,
        \`is_active\` integer not null default true,
        \`is_archived\` integer not null default false,
        \`archived_at\` datetime null,
        \`url\` text null,
        \`notes\` text null,
        \`reminder_lead_time\` integer null,
        \`reminder_repeat\` text null,
        \`last_reminder_sent_at\` datetime null,
        constraint \`subscription_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade,
        constraint \`subscription_category_id_foreign\` foreign key(\`category_id\`) references \`category\`(\`id\`) on delete set null on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`subscription_user_id_index\` on \`subscription\` (\`user_id\`);`);
    this.addSql(
      `create index \`subscription_category_id_index\` on \`subscription\` (\`category_id\`);`
    );

    // ============================================================================
    // TABLE: document_type
    // ============================================================================
    this.addSql(`
      create table \`document_type\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`name\` text not null,
        \`user_id\` text null,
        \`is_system\` integer not null default false,
        constraint \`document_type_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on delete set null on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`document_type_user_id_index\` on \`document_type\` (\`user_id\`);`);

    // ============================================================================
    // TABLE: document
    // ============================================================================
    this.addSql(`
      create table \`document\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`user_id\` text not null,
        \`name\` text not null,
        \`type\` text not null,
        \`custom_type\` text null,
        \`document_number\` text null,
        \`issue_date\` datetime null,
        \`expiry_date\` datetime not null,
        \`issuing_authority\` text null,
        \`url\` text null,
        \`notes\` text null,
        \`reminder_lead_time\` text null,
        \`reminder_repeat\` text null,
        \`is_active\` integer not null default true,
        \`last_reminder_sent_at\` datetime null,
        constraint \`document_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`document_user_id_index\` on \`document\` (\`user_id\`);`);

    // ============================================================================
    // TABLE: reminder
    // ============================================================================
    this.addSql(`
      create table \`reminder\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`user_id\` text not null,
        \`title\` text not null,
        \`description\` text null,
        \`due_date\` datetime not null,
        \`priority\` text check (\`priority\` in ('low', 'medium', 'high')) not null default 'medium',
        \`is_completed\` integer not null default false,
        \`entity_type\` text null,
        \`entity_id\` text null,
        \`is_active\` integer not null default true,
        \`notify_via\` text check (\`notify_via\` in ('app', 'email', 'webhook')) not null default 'app',
        \`webhook_url\` text null,
        \`reminder_lead_time\` integer null,
        \`reminder_repeat\` text null,
        \`last_reminder_sent_at\` datetime null,
        constraint \`reminder_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`reminder_user_id_index\` on \`reminder\` (\`user_id\`);`);

    // ============================================================================
    // TABLE: notification
    // ============================================================================
    this.addSql(`
      create table \`notification\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`user_id\` text not null,
        \`reminder_id\` text null,
        \`title\` text not null,
        \`message\` text not null,
        \`type\` text check (\`type\` in ('info', 'warning', 'danger')) not null default 'info',
        \`is_read\` integer not null default false,
        constraint \`notification_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade,
        constraint \`notification_reminder_id_foreign\` foreign key(\`reminder_id\`) references \`reminder\`(\`id\`) on delete set null on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`notification_user_id_index\` on \`notification\` (\`user_id\`);`);
    this.addSql(
      `create index \`notification_reminder_id_index\` on \`notification\` (\`reminder_id\`);`
    );

    // ============================================================================
    // TABLE: setting
    // ============================================================================
    this.addSql(`
      create table \`setting\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`key\` text not null,
        \`value\` text not null,
        \`description\` text null,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create unique index \`setting_key_unique\` on \`setting\` (\`key\`);`);

    // Seed default SMTP settings
    this.addSql(`
      INSERT OR IGNORE INTO setting (id, key, value, description, created_at, updated_at)
      VALUES
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'smtp_enabled', 'false', 'Enable database SMTP configuration (overrides environment variables)', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'smtp_host', '', 'SMTP server hostname', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'smtp_port', '587', 'SMTP server port', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'smtp_user', '', 'SMTP username', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'smtp_pass', '', 'SMTP password (encrypted)', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'smtp_from', '', 'SMTP from email address', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'smtp_secure', 'false', 'Use TLS/SSL for SMTP connection', datetime('now'), datetime('now'));
    `);

    // Seed default Webhook settings
    this.addSql(`
      INSERT OR IGNORE INTO setting (id, key, value, description, created_at, updated_at)
      VALUES
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'webhook_enabled', 'false', 'Enable global webhook notifications', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'webhook_url', '', 'Global webhook URL for notifications', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'webhook_secret', '', 'Secret for signing webhook payloads (HMAC-SHA256)', datetime('now'), datetime('now')),
        (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), 'webhook_events', 'reminder,subscription,document', 'Comma-separated list of event types to send', datetime('now'), datetime('now'));
    `);

    // ============================================================================
    // TABLE: refresh_token
    // ============================================================================
    this.addSql(`
      create table \`refresh_token\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`token_hash\` text not null,
        \`user_id\` text not null,
        \`expires_at\` datetime not null,
        \`revoked\` integer not null default false,
        \`replaced_by_token_hash\` text null,
        constraint \`refresh_token_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`refresh_token_user_id_index\` on \`refresh_token\` (\`user_id\`);`);

    // ============================================================================
    // TABLE: audit_log
    // ============================================================================
    this.addSql(`
      create table \`audit_log\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`user_id\` text null,
        \`user_email\` text null,
        \`user_role\` text null,
        \`action_type\` text check (\`action_type\` in ('admin', 'auth', 'security', 'data')) not null,
        \`action\` text check (\`action\` in ('user_created', 'user_updated', 'user_deleted', 'settings_updated', 'category_created', 'category_updated', 'category_deleted', 'login', 'logout', 'register', 'password_change', 'password_reset_request', 'password_reset_complete', 'login_failed', 'unauthorized_access', 'rate_limit_exceeded', 'token_refreshed', 'token_invalidated', 'subscription_created', 'subscription_updated', 'subscription_deleted', 'document_created', 'document_updated', 'document_deleted')) not null,
        \`status\` text check (\`status\` in ('success', 'failure', 'partial')) not null default 'success',
        \`entity_type\` text null,
        \`entity_id\` text null,
        \`ip_address\` text null,
        \`user_agent\` text null,
        \`description\` text not null,
        \`metadata\` json null,
        \`error_message\` text null,
        \`session_id\` text null,
        constraint \`audit_log_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on delete set null on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`audit_log_user_id_index\` on \`audit_log\` (\`user_id\`);`);
    this.addSql(`create index \`audit_log_created_at_index\` on \`audit_log\` (\`created_at\`);`);
    this.addSql(
      `create index \`audit_log_action_type_action_index\` on \`audit_log\` (\`action_type\`, \`action\`);`
    );
    this.addSql(
      `create index \`audit_log_user_id_action_type_action_index\` on \`audit_log\` (\`user_id\`, \`action_type\`, \`action\`);`
    );

    // ============================================================================
    // TABLE: api_key
    // ============================================================================
    this.addSql(`
      create table \`api_key\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`name\` text not null,
        \`prefix\` text not null,
        \`key_hash\` text not null,
        \`permission\` text check (\`permission\` in ('read-only', 'sync', 'full-access')) not null default 'read-only',
        \`last_used_at\` datetime null,
        \`expires_at\` datetime null,
        \`user_id\` text not null,
        constraint \`api_key_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`api_key_user_id_index\` on \`api_key\` (\`user_id\`);`);

    // ============================================================================
    // TABLE: auth_provider
    // ============================================================================
    this.addSql(`
      create table \`auth_provider\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`slug\` text not null,
        \`name\` text not null,
        \`enabled\` integer not null default false,
        \`icon_url\` text null,
        \`client_id\` text not null,
        \`client_secret\` text not null,
        \`issuer_url\` text null,
        \`authorization_url\` text null,
        \`token_url\` text null,
        \`user_info_url\` text null,
        \`scopes\` text not null default 'openid profile email',
        primary key (\`id\`)
      )
    `);
    this.addSql(
      `create unique index \`auth_provider_slug_unique\` on \`auth_provider\` (\`slug\`);`
    );

    // ============================================================================
    // TABLE: user_identity
    // ============================================================================
    this.addSql(`
      create table \`user_identity\` (
        \`id\` text not null,
        \`created_at\` datetime not null,
        \`updated_at\` datetime not null,
        \`user_id\` text not null,
        \`provider\` text not null,
        \`provider_id\` text not null,
        \`profile_data\` json null,
        constraint \`user_identity_user_id_foreign\` foreign key(\`user_id\`) references \`user\`(\`id\`) on update cascade,
        primary key (\`id\`)
      )
    `);
    this.addSql(`create index \`user_identity_user_id_index\` on \`user_identity\` (\`user_id\`);`);
    this.addSql(
      `create unique index \`user_identity_provider_provider_id_unique\` on \`user_identity\` (\`provider\`, \`provider_id\`);`
    );
  }
}
