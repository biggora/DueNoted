import { Seeder } from '@mikro-orm/seeder';
import { EntityManager, FilterQuery, RequiredEntityData } from '@mikro-orm/core';
import { CategoryEntity } from '@/entities/Category.entity';
import { SettingEntity } from '@/entities/Setting.entity';
import { DocumentTypeEntity } from '@/entities/DocumentType.entity';
import { SystemCategories } from '@/config/category';
import { SystemDocumentTypes } from '@/config/document';

/**
 * Default Database Seeder
 *
 * This seeder creates system categories and default settings required for the application to function.
 * It runs automatically after database initialization/migrations.
 *
 * For demo data (admin user + sample data), run DemoDataSeeder separately:
 * npm run db:seed:demo
 */
export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    // Create system categories if they don't exist
    for (const data of SystemCategories) {
      const exists = await em.findOne(CategoryEntity, {
        name: data.name,
        isSystem: true,
      } as FilterQuery<CategoryEntity>);
      if (!exists) {
        em.create(CategoryEntity, {
          ...data,
          isSystem: true,
        } as RequiredEntityData<CategoryEntity>);
      }
    }

    // Create system document types if they don't exist
    for (const data of SystemDocumentTypes) {
      const exists = await em.findOne(DocumentTypeEntity, {
        name: data.name,
        isSystem: true,
      } as FilterQuery<DocumentTypeEntity>);
      if (!exists) {
        em.create(DocumentTypeEntity, {
          ...data,
          isSystem: true,
        } as RequiredEntityData<DocumentTypeEntity>);
      }
    }

    // Seed default settings
    const { v4: uuidv4 } = await import('uuid');

    const settings = [
      // SMTP settings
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
      // Webhook settings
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
      {
        id: uuidv4(),
        key: 'webhook_format',
        value: 'auto',
        description: 'Global webhook body format (auto, json, discord, slack, text)',
      },
    ];

    for (const setting of settings) {
      const exists = await em.findOne(SettingEntity, {
        key: setting.key,
      } as FilterQuery<SettingEntity>);
      if (!exists) {
        em.create(SettingEntity, setting as RequiredEntityData<SettingEntity>);
      }
    }
  }
}
