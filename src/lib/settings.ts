import { getEM } from '@/lib/db';
import { SettingEntity } from '@/entities/Setting.entity';
import { EmailConfig } from '@/lib/email';
import { WebhookFormats, type WebhookFormat } from '@/config';

export interface WebhookConfig {
  enabled: boolean;
  url: string;
  secret: string;
  events: string[];
  format: WebhookFormat;
}

export interface SmtpConfig extends EmailConfig {
  enabled: boolean;
}

export interface AppriseConfig {
  enabled: boolean;
  url: string;
  urls: string;
}

export interface ReminderDefaults {
  subscription: {
    leadTime: number;
    repeat: string;
  };
  document: {
    leadTime: string;
    repeat: string;
  };
}

/**
 * Get a single setting value by key
 */
export async function getSetting(key: string): Promise<string | null> {
  const em = await getEM();
  const setting = await em.findOne(SettingEntity, { key });
  return setting?.value ?? null;
}

/**
 * Get multiple settings by prefix (e.g., 'smtp_' or 'webhook_')
 */
export async function getSettingsByPrefix(prefix: string): Promise<Record<string, string>> {
  const em = await getEM();
  const settings = await em.find(SettingEntity, {
    key: { $like: `${prefix}%` },
  });

  const result: Record<string, string> = {};
  for (const setting of settings) {
    // Remove prefix from key for cleaner access
    const shortKey = setting.key.replace(prefix, '');
    result[shortKey] = setting.value;
  }
  return result;
}

/**
 * Set a single setting value
 */
export async function setSetting(key: string, value: string): Promise<void> {
  const em = await getEM();
  let setting = await em.findOne(SettingEntity, { key });

  if (setting) {
    setting.value = value;
    setting.updatedAt = new Date();
  } else {
    setting = em.create(SettingEntity, {
      key,
      value,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  await em.persist(setting).flush();
}

/**
 * Set multiple settings at once
 */
export async function setSettings(settings: Record<string, string>): Promise<void> {
  const em = await getEM();

  for (const [key, value] of Object.entries(settings)) {
    let setting = await em.findOne(SettingEntity, { key });

    if (setting) {
      setting.value = value;
      setting.updatedAt = new Date();
    } else {
      setting = em.create(SettingEntity, {
        key,
        value,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    em.persist(setting);
  }

  await em.flush();
}

/**
 * Get SMTP configuration from database
 * Returns null if database SMTP is disabled
 */
export async function getSmtpConfig(): Promise<SmtpConfig | null> {
  const settings = await getSettingsByPrefix('smtp_');

  const enabled = settings.enabled === 'true';

  if (!enabled) {
    return null;
  }

  const host = settings.host;
  const port = parseInt(settings.port || '587', 10);
  const user = settings.user;
  const pass = settings.pass;
  const from = settings.from || user;
  const secure = settings.secure === 'true';

  // Validate required fields
  if (!host || !user || !pass) {
    return null;
  }

  return {
    enabled,
    host,
    port,
    user,
    pass,
    from: from || user,
    secure,
  };
}

/**
 * Get webhook configuration from database
 */
export async function getWebhookConfig(): Promise<WebhookConfig | null> {
  const settings = await getSettingsByPrefix('webhook_');

  const enabled = settings.enabled === 'true';

  if (!enabled) {
    return null;
  }

  const url = settings.url;
  const secret = settings.secret || '';
  const events = (settings.events || 'reminder,subscription,document')
    .split(',')
    .map((e) => e.trim());

  // Validate required fields
  if (!url) {
    return null;
  }

  const format = WebhookFormats.find((f) => f === settings.format) ?? 'auto';

  return {
    enabled,
    url,
    secret,
    events,
    format,
  };
}

/**
 * Get apprise configuration from database
 */
export async function getAppriseConfig(): Promise<AppriseConfig | null> {
  const settings = await getSettingsByPrefix('apprise_');

  const enabled = settings.enabled === 'true';

  if (!enabled) {
    return null;
  }

  const url = settings.url || '';
  const urls = settings.urls || '';

  // Validate required fields
  if (!url) {
    return null;
  }

  return {
    enabled,
    url,
    urls,
  };
}

/**
 * Check if SMTP is configured in database
 */
export async function isSmtpConfiguredInDb(): Promise<boolean> {
  const config = await getSmtpConfig();
  return config !== null && config.enabled;
}

/**
 * Check if webhook is configured
 */
export async function isWebhookConfigured(): Promise<boolean> {
  const config = await getWebhookConfig();
  return config !== null && config.enabled;
}

/**
 * Check if apprise is configured
 */
export async function isAppriseConfigured(): Promise<boolean> {
  const config = await getAppriseConfig();
  return config !== null && config.enabled;
}

/**
 * Get the source of email configuration
 */
export async function getEmailConfigSource(): Promise<'database' | 'environment' | 'none'> {
  const dbConfig = await getSmtpConfig();
  if (dbConfig) {
    return 'database';
  }

  // Check environment variables
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    return 'environment';
  }

  return 'none';
}

/**
 * Get default reminder settings from database
 * Returns defaults if not configured
 */
export async function getReminderDefaults(): Promise<ReminderDefaults> {
  const settings = await getSettingsByPrefix('reminder_default_');

  // Subscription defaults: 3 days in advance, repeat daily
  const subscriptionDaysBefore = parseInt(settings.subscription_days_before || '3', 10);
  const subscriptionRepeat = settings.subscription_repeat || 'once_daily';

  // Document defaults: 3 months in advance, repeat weekly
  const documentLeadTime = settings.document_lead_time || '3m';
  const documentRepeat = settings.document_repeat || 'weekly';

  return {
    subscription: {
      leadTime: subscriptionDaysBefore,
      repeat: subscriptionRepeat,
    },
    document: {
      leadTime: documentLeadTime,
      repeat: documentRepeat,
    },
  };
}

/**
 * Set default reminder settings
 */
export async function setReminderDefaults(defaults: ReminderDefaults): Promise<void> {
  const settings: Record<string, string> = {
    reminder_default_subscription_days_before: String(defaults.subscription.leadTime),
    reminder_default_subscription_repeat: defaults.subscription.repeat,
    reminder_default_document_lead_time: defaults.document.leadTime,
    reminder_default_document_repeat: defaults.document.repeat,
  };

  await setSettings(settings);
}

export interface IntegrationConfig {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
}

/**
 * Get integration configuration from database
 */
export async function getIntegrationConfig(
  provider: 'google' | 'github'
): Promise<IntegrationConfig> {
  const settings = await getSettingsByPrefix(`integration_${provider}_`);

  return {
    enabled: settings.enabled === 'true',
    clientId: settings.client_id || '',
    clientSecret: settings.client_secret || '',
  };
}

/**
 * Set integration configuration
 */
export async function setIntegrationConfig(
  provider: 'google' | 'github',
  config: IntegrationConfig
): Promise<void> {
  const settings: Record<string, string> = {
    [`integration_${provider}_enabled`]: String(config.enabled),
    [`integration_${provider}_client_id`]: config.clientId,
    [`integration_${provider}_client_secret`]: config.clientSecret,
  };

  await setSettings(settings);
}
