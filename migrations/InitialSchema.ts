import { Migration } from '@mikro-orm/migrations';
import { EntityManager } from '@mikro-orm/core';

/**
 * Initial Schema Migration
 * Database-agnostic migration that works with SQLite, PostgreSQL, and MySQL
 */
export class InitialSchema extends Migration {
  override async up(): Promise<void> {
    // Get the EntityManager from the migrator
    const em = this.getEntityManager();
    this.addSql(`
      CREATE TABLE password_reset_token (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        token TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        used INTEGER NOT NULL DEFAULT 0,
        user_id TEXT NOT NULL,
        CONSTRAINT password_reset_token_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(
      `CREATE INDEX password_reset_token_user_id_index ON password_reset_token (user_id)`
    );

    // ============================================================================
    // TABLE: user
    // ============================================================================
    this.addSql(`
      CREATE TABLE user (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        email TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT CHECK (role IN ('user', 'admin')) NOT NULL DEFAULT 'user',
        locale TEXT NOT NULL DEFAULT 'en',
        theme TEXT NOT NULL DEFAULT 'system',
        currency TEXT NOT NULL DEFAULT 'USD',
        default_reminder_days JSON,
        default_subscription_reminder JSON,
        default_document_reminder JSON,
        google_id TEXT,
        github_id TEXT,
        avatar_url TEXT,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE UNIQUE INDEX user_email_unique ON user (email)`);
    this.addSql(`CREATE UNIQUE INDEX user_google_id_unique ON user (google_id)`);
    this.addSql(`CREATE UNIQUE INDEX user_github_id_unique ON user (github_id)`);

    // ============================================================================
    // TABLE: category
    // ============================================================================
    this.addSql(`
      CREATE TABLE category (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        icon TEXT,
        is_system INTEGER NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        user_id TEXT,
        CONSTRAINT category_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON DELETE SET NULL ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX category_user_id_index ON category (user_id)`);

    // ============================================================================
    // TABLE: subscription
    // ============================================================================
    this.addSql(`
      CREATE TABLE subscription (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        user_id TEXT NOT NULL,
        category_id TEXT,
        name TEXT NOT NULL,
        description TEXT,
        amount DECIMAL(10,2) NOT NULL,
        currency TEXT NOT NULL,
        billing_cycle TEXT NOT NULL,
        start_date DATETIME NOT NULL,
        next_billing_date DATETIME NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        is_archived INTEGER NOT NULL DEFAULT 0,
        archived_at DATETIME,
        url TEXT,
        notes TEXT,
        reminder_lead_time INTEGER,
        reminder_repeat TEXT,
        last_reminder_sent_at DATETIME,
        CONSTRAINT subscription_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON UPDATE CASCADE,
        CONSTRAINT subscription_category_id_foreign FOREIGN KEY(category_id) REFERENCES category(id) ON DELETE SET NULL ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX subscription_user_id_index ON subscription (user_id)`);
    this.addSql(`CREATE INDEX subscription_category_id_index ON subscription (category_id)`);

    // ============================================================================
    // TABLE: document_type
    // ============================================================================
    this.addSql(`
      CREATE TABLE document_type (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        name TEXT NOT NULL,
        user_id TEXT,
        is_system INTEGER NOT NULL DEFAULT 0,
        CONSTRAINT document_type_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON DELETE SET NULL ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX document_type_user_id_index ON document_type (user_id)`);

    // ============================================================================
    // TABLE: document
    // ============================================================================
    this.addSql(`
      CREATE TABLE document (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        custom_type TEXT,
        document_number TEXT,
        issue_date DATETIME,
        expiry_date DATETIME,
        issuing_authority TEXT,
        url TEXT,
        notes TEXT,
        reminder_lead_time INTEGER,
        reminder_repeat TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        last_reminder_sent_at DATETIME,
        CONSTRAINT document_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX document_user_id_index ON document (user_id)`);

    // ============================================================================
    // TABLE: reminder
    // ============================================================================
    this.addSql(`
      CREATE TABLE reminder (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        due_date DATETIME NOT NULL,
        priority TEXT CHECK (priority IN ('low', 'medium', 'high')) NOT NULL DEFAULT 'medium',
        is_completed INTEGER NOT NULL DEFAULT 0,
        entity_type TEXT,
        entity_id TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        notify_via TEXT CHECK (notify_via IN ('app', 'email', 'webhook')) NOT NULL DEFAULT 'app',
        webhook_url TEXT,
        reminder_lead_time INTEGER,
        reminder_repeat TEXT,
        last_reminder_sent_at DATETIME,
        CONSTRAINT reminder_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX reminder_user_id_index ON reminder (user_id)`);

    // ============================================================================
    // TABLE: notification
    // ============================================================================
    this.addSql(`
      CREATE TABLE notification (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        user_id TEXT NOT NULL,
        reminder_id TEXT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT CHECK (type IN ('info', 'warning', 'danger')) NOT NULL DEFAULT 'info',
        is_read INTEGER NOT NULL DEFAULT 0,
        CONSTRAINT notification_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON UPDATE CASCADE,
        CONSTRAINT notification_reminder_id_foreign FOREIGN KEY(reminder_id) REFERENCES reminder(id) ON DELETE SET NULL ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX notification_user_id_index ON notification (user_id)`);
    this.addSql(`CREATE INDEX notification_reminder_id_index ON notification (reminder_id)`);

    // ============================================================================
    // TABLE: setting
    // ============================================================================
    this.addSql(`
      CREATE TABLE setting (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        description TEXT,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE UNIQUE INDEX setting_key_unique ON setting (key)`);

    // Seed default settings using MikroORM
    await this.seedSettings(em);

    // ============================================================================
    // TABLE: refresh_token
    // ============================================================================
    this.addSql(`
      CREATE TABLE refresh_token (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        token_hash TEXT NOT NULL,
        user_id TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        revoked INTEGER NOT NULL DEFAULT 0,
        replaced_by_token_hash TEXT,
        CONSTRAINT refresh_token_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX refresh_token_user_id_index ON refresh_token (user_id)`);

    // ============================================================================
    // TABLE: audit_log
    // ============================================================================
    this.addSql(`
      CREATE TABLE audit_log (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        user_id TEXT,
        user_email TEXT,
        user_role TEXT,
        action_type TEXT CHECK (action_type IN ('admin', 'auth', 'security', 'data')) NOT NULL,
        action TEXT CHECK (action IN ('user_created', 'user_updated', 'user_deleted', 'settings_updated', 'category_created', 'category_updated', 'category_deleted', 'login', 'logout', 'register', 'password_change', 'password_reset_request', 'password_reset_complete', 'login_failed', 'unauthorized_access', 'rate_limit_exceeded', 'token_refreshed', 'token_invalidated', 'subscription_created', 'subscription_updated', 'subscription_deleted', 'document_created', 'document_updated', 'document_deleted')) NOT NULL,
        status TEXT CHECK (status IN ('success', 'failure', 'partial')) NOT NULL DEFAULT 'success',
        entity_type TEXT,
        entity_id TEXT,
        ip_address TEXT,
        user_agent TEXT,
        description TEXT NOT NULL,
        metadata JSON,
        error_message TEXT,
        session_id TEXT,
        CONSTRAINT audit_log_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON DELETE SET NULL ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX audit_log_user_id_index ON audit_log (user_id)`);
    this.addSql(`CREATE INDEX audit_log_created_at_index ON audit_log (created_at)`);
    this.addSql(
      `CREATE INDEX audit_log_action_type_action_index ON audit_log (action_type, action)`
    );
    this.addSql(
      `CREATE INDEX audit_log_user_id_action_type_action_index ON audit_log (user_id, action_type, action)`
    );

    // ============================================================================
    // TABLE: api_key
    // ============================================================================
    this.addSql(`
      CREATE TABLE api_key (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        name TEXT NOT NULL,
        prefix TEXT NOT NULL,
        key_hash TEXT NOT NULL,
        permission TEXT CHECK (permission IN ('read-only', 'sync', 'full-access')) NOT NULL DEFAULT 'read-only',
        last_used_at DATETIME,
        expires_at DATETIME,
        user_id TEXT NOT NULL,
        CONSTRAINT api_key_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX api_key_user_id_index ON api_key (user_id)`);

    // ============================================================================
    // TABLE: auth_provider
    // ============================================================================
    this.addSql(`
      CREATE TABLE auth_provider (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        slug TEXT NOT NULL,
        name TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 0,
        icon_url TEXT,
        client_id TEXT NOT NULL,
        client_secret TEXT NOT NULL,
        issuer_url TEXT,
        authorization_url TEXT,
        token_url TEXT,
        user_info_url TEXT,
        scopes TEXT NOT NULL DEFAULT 'openid profile email',
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE UNIQUE INDEX auth_provider_slug_unique ON auth_provider (slug)`);

    // ============================================================================
    // TABLE: user_identity
    // ============================================================================
    this.addSql(`
      CREATE TABLE user_identity (
        id TEXT NOT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        user_id TEXT NOT NULL,
        provider TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        profile_data JSON,
        CONSTRAINT user_identity_user_id_foreign FOREIGN KEY(user_id) REFERENCES user(id) ON UPDATE CASCADE,
        PRIMARY KEY (id)
      )
    `);
    this.addSql(`CREATE INDEX user_identity_user_id_index ON user_identity (user_id)`);
    this.addSql(
      `CREATE UNIQUE INDEX user_identity_provider_provider_id_unique ON user_identity (provider, provider_id)`
    );
  }

  /**
   * Seed default settings
   */
  private async seedSettings(em: EntityManager): Promise<void> {
    const { SettingEntity } = await import('@/entities/Setting.entity');

    // Check if settings already exist
    const existing = await em.findOne(SettingEntity, { key: 'smtp_enabled' });
    if (existing) {
      return; // Settings already seeded
    }

    // Import UUID generator
    const { v4: uuidv4 } = await import('uuid');

    // Seed SMTP settings
    const smtpSettings = [
      {
        id: uuidv4(),
        key: 'smtp_enabled',
        value: 'false',
        description: 'Enable database SMTP configuration (overrides environment variables)',
      },
      {
        id: uuidv4(),
        key: 'smtp_host',
        value: '',
        description: 'SMTP server hostname',
      },
      {
        id: uuidv4(),
        key: 'smtp_port',
        value: '587',
        description: 'SMTP server port',
      },
      {
        id: uuidv4(),
        key: 'smtp_user',
        value: '',
        description: 'SMTP username',
      },
      {
        id: uuidv4(),
        key: 'smtp_pass',
        value: '',
        description: 'SMTP password (encrypted)',
      },
      {
        id: uuidv4(),
        key: 'smtp_from',
        value: '',
        description: 'SMTP from email address',
      },
      {
        id: uuidv4(),
        key: 'smtp_secure',
        value: 'false',
        description: 'Use TLS/SSL for SMTP connection',
      },
    ];

    // Seed webhook settings
    const webhookSettings = [
      {
        id: uuidv4(),
        key: 'webhook_enabled',
        value: 'false',
        description: 'Enable global webhook notifications',
      },
      {
        id: uuidv4(),
        key: 'webhook_url',
        value: '',
        description: 'Global webhook URL for notifications',
      },
      {
        id: uuidv4(),
        key: 'webhook_secret',
        value: '',
        description: 'Secret for signing webhook payloads (HMAC-SHA256)',
      },
      {
        id: uuidv4(),
        key: 'webhook_events',
        value: 'reminder,subscription,document',
        description: 'Comma-separated list of event types to send',
      },
    ];

    // Create all settings
    for (const setting of [...smtpSettings, ...webhookSettings]) {
      const entity = em.create(SettingEntity, setting as any);
      em.persist(entity);
    }

    await em.flush();
  }
}
