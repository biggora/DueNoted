import { Migration } from '@mikro-orm/migrations';

export class Migration20260119110000 extends Migration {
  override async up(): Promise<void> {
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
  }

  override async down(): Promise<void> {
    // Remove SMTP settings
    this.addSql(`DELETE FROM setting WHERE key LIKE 'smtp_%';`);

    // Remove Webhook settings
    this.addSql(`DELETE FROM setting WHERE key LIKE 'webhook_%';`);
  }
}
