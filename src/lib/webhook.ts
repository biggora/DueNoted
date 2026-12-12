import { createHmac } from 'crypto';
import { getWebhookConfig } from '@/lib/settings';
import { format } from 'date-fns';
import { APP_NAME } from './constants';
import { WebhookFormats, type WebhookFormat } from '@/config';
import {
  NotificationWebhookEvent,
  NotificationWebhookEvents,
  UserNotificationWebhookConfig,
  UserWebhookTarget,
} from '@/entities/User.entity';

export { WebhookFormats, type WebhookFormat };

export interface WebhookPayload {
  event: string;
  timestamp: string;
  data: Record<string, unknown>;
}

export interface WebhookResult {
  success: boolean;
  statusCode?: number;
  responseTime?: number;
  error?: string;
}

export interface SanitizedNotificationWebhookConfig {
  enabled: boolean;
  url: string;
  hasSecret: boolean;
  events: NotificationWebhookEvent[];
}

export interface SanitizedWebhookTarget {
  id: string;
  name: string;
  enabled: boolean;
  url: string;
  hasSecret: boolean;
  format: WebhookFormat;
  events: NotificationWebhookEvent[];
}

export interface WebhookDispatchConfig {
  enabled: boolean;
  url: string;
  secret?: string;
  events: string[];
  /** Body format, `auto` (default) picks one from the URL. */
  format?: WebhookFormat;
  /** Human-readable label used in logs instead of the URL. */
  name?: string;
}

function isDiscordWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();
    return (
      (hostname === 'discord.com' || hostname === 'discordapp.com') &&
      parsed.pathname.startsWith('/api/webhooks/')
    );
  } catch {
    return false;
  }
}

function getPayloadContent(payload: WebhookPayload): string {
  const content = payload.data.content ?? payload.data.text ?? payload.data.message;

  if (typeof content === 'string' && content.trim()) {
    return content.slice(0, 2000);
  }

  return `${APP_NAME} ${payload.event} notification`.slice(0, 2000);
}

function isSlackWebhookUrl(url: string): boolean {
  try {
    return new URL(url).hostname.toLowerCase() === 'hooks.slack.com';
  } catch {
    return false;
  }
}

function resolveFormat(url: string, format: WebhookFormat): Exclude<WebhookFormat, 'auto'> {
  if (format !== 'auto') return format;
  if (isDiscordWebhookUrl(url)) return 'discord';
  if (isSlackWebhookUrl(url)) return 'slack';
  return 'json';
}

export function createRequestBody(
  payload: WebhookPayload,
  url: string,
  format: WebhookFormat = 'auto'
): string {
  switch (resolveFormat(url, format)) {
    case 'discord':
      return JSON.stringify({
        content: getPayloadContent(payload),
        username: APP_NAME,
        allowed_mentions: { parse: [] },
      });
    case 'slack':
      return JSON.stringify({ text: getPayloadContent(payload) });
    case 'text':
      return JSON.stringify({ content: getPayloadContent(payload), author: APP_NAME });
    default:
      return JSON.stringify(payload);
  }
}

/**
 * Sign a payload using HMAC-SHA256
 */
export function signPayload(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

export function sanitizeNotificationWebhook(
  config?: UserNotificationWebhookConfig | null
): SanitizedNotificationWebhookConfig {
  return {
    enabled: config?.enabled ?? false,
    url: config?.url ?? '',
    hasSecret: Boolean(config?.secret),
    events:
      config?.events && config.events.length > 0
        ? [...config.events]
        : [...NotificationWebhookEvents],
  };
}

/**
 * Send a webhook notification
 */
export async function sendWebhook(
  payload: WebhookPayload,
  config?: WebhookDispatchConfig | null
): Promise<WebhookResult> {
  const webhookConfig = config ?? (await getWebhookConfig());

  if (!webhookConfig || !webhookConfig.enabled || !webhookConfig.url) {
    return {
      success: false,
      error: 'Webhook not configured',
    };
  }

  const startTime = Date.now();

  try {
    const body = createRequestBody(payload, webhookConfig.url, webhookConfig.format);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Webhook-Event': payload.event,
      'X-Webhook-Timestamp': payload.timestamp,
    };

    // Add signature if secret is configured
    if (webhookConfig.secret) {
      const signature = signPayload(body, webhookConfig.secret);
      headers['X-Webhook-Signature'] = `sha256=${signature}`;
    }

    const response = await fetch(webhookConfig.url, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(10000),
    });

    const responseTime = Date.now() - startTime;

    return {
      success: response.ok,
      statusCode: response.status,
      responseTime,
      error: response.ok ? undefined : `HTTP ${response.status}: ${response.statusText}`,
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    return {
      success: false,
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send a test webhook
 */
export async function sendTestWebhook(
  url?: string,
  config?: WebhookDispatchConfig | null
): Promise<WebhookResult> {
  const webhookConfig = config ?? (await getWebhookConfig());

  const targetUrl = url || webhookConfig?.url;
  if (!targetUrl) {
    return {
      success: false,
      error: 'No webhook URL provided',
    };
  }

  const testPayload: WebhookPayload = {
    event: 'test',
    timestamp: new Date().toISOString(),
    data: {
      message: `This is a test webhook from ${APP_NAME}`,
      sentAt: format(new Date(), 'yyyy-MM-dd HH:mm:ss'),
    },
  };

  // Use temporary config for test if URL is provided
  const testConfig: WebhookDispatchConfig = {
    enabled: true,
    url: targetUrl,
    secret: webhookConfig?.secret || '',
    events: ['test'],
    format: webhookConfig?.format,
  };

  return sendWebhook(testPayload, testConfig);
}

type WebhookUser = {
  notificationWebhooks?: UserWebhookTarget[] | null;
  notificationWebhook?: UserNotificationWebhookConfig | null;
};

/**
 * User webhook targets. Users that have not saved the multi-target list yet
 * fall back to their legacy single webhook, exposed as one `auto` target.
 */
export function getUserWebhookTargets(user?: WebhookUser | null): UserWebhookTarget[] {
  if (Array.isArray(user?.notificationWebhooks)) {
    return user.notificationWebhooks;
  }

  const legacy = user?.notificationWebhook;
  if (legacy?.url) {
    return [{ id: 'legacy', name: 'Webhook', format: 'auto', ...legacy }];
  }

  return [];
}

export function sanitizeWebhookTargets(targets: UserWebhookTarget[]): SanitizedWebhookTarget[] {
  return targets.map(({ secret, ...target }) => ({
    ...target,
    hasSecret: Boolean(secret),
    events: [...target.events],
  }));
}

/**
 * All webhooks an event should go to: the user's enabled targets subscribed
 * to the event. A user with at least one enabled target has opted out of the
 * global admin webhook (even for events none of their targets listens to); a
 * user without one falls back to it.
 */
export async function resolveWebhookTargets(
  eventType: NotificationWebhookEvent,
  user?: WebhookUser | null
): Promise<WebhookDispatchConfig[]> {
  const enabledTargets = getUserWebhookTargets(user).filter((target) => target.enabled);

  if (enabledTargets.length > 0) {
    return enabledTargets
      .filter((target) => target.url && target.events.includes(eventType))
      .map((target) => ({
        enabled: true,
        url: target.url,
        secret: target.secret,
        events: [...target.events],
        format: target.format,
        name: target.name,
      }));
  }

  const globalConfig = await getWebhookConfig();
  if (!globalConfig || !globalConfig.enabled || !globalConfig.url) {
    return [];
  }

  if (!globalConfig.events.includes(eventType)) {
    return [];
  }

  return [{ ...globalConfig, name: 'Global webhook' }];
}

/**
 * Create a reminder webhook payload
 */
export function createReminderWebhookPayload(data: {
  title: string;
  message: string;
  targetDate: Date;
  daysUntil: number;
  entityType?: string;
  entityName?: string;
}): WebhookPayload {
  const formattedDate = format(data.targetDate, 'dd.MM.yyyy');

  // Format message for chat apps (Discord, Slack, etc.)
  const content = `**${data.title}**\n${data.message}\nDate: ${formattedDate}`;

  return {
    event: 'reminder',
    timestamp: new Date().toISOString(),
    data: {
      content, // For Discord/Slack compatibility
      text: content, // For generic compatibility
      title: data.title,
      message: data.message,
      targetDate: data.targetDate.toISOString(),
      formattedDate,
      daysUntil: data.daysUntil,
      entityType: data.entityType,
      entityName: data.entityName,
    },
  };
}

/**
 * Create a subscription webhook payload
 */
export function createSubscriptionWebhookPayload(data: {
  action: 'created' | 'updated' | 'deleted' | 'payment_due';
  subscriptionId: string;
  name: string;
  amount?: number;
  currency?: string;
  nextBillingDate?: Date;
  daysUntil?: number;
  categoryName?: string;
  url?: string;
}): WebhookPayload {
  const formattedNextBillingDate = data.nextBillingDate
    ? format(data.nextBillingDate, 'dd.MM.yyyy')
    : undefined;

  const contentLines = [`Subscription ${data.action}: ${data.name}`];

  if (formattedNextBillingDate) {
    contentLines.push(`Date: ${formattedNextBillingDate}`);
  }

  if (data.categoryName) {
    contentLines.push(`Category: ${data.categoryName}`);
  }

  if (data.amount !== undefined) {
    contentLines.push(`Amount: ${data.amount}${data.currency ? ` ${data.currency}` : ''}`);
  } else {
    contentLines.push('Amount: Unknown');
  }

  if (data.url) {
    contentLines.push(`Link: ${data.url}`);
  }

  return {
    event: 'subscription',
    timestamp: new Date().toISOString(),
    data: {
      action: data.action,
      subscriptionId: data.subscriptionId,
      name: data.name,
      amount: data.amount,
      currency: data.currency,
      nextBillingDate: data.nextBillingDate?.toISOString(),
      formattedNextBillingDate,
      daysUntil: data.daysUntil,
      categoryName: data.categoryName,
      url: data.url,
      content: contentLines.join('\n'),
    },
  };
}

/**
 * Create a document webhook payload
 */
export function createDocumentWebhookPayload(data: {
  action: 'created' | 'updated' | 'deleted' | 'expiring';
  documentId: string;
  name: string;
  type?: string;
  expiryDate?: Date;
  daysUntil?: number;
}): WebhookPayload {
  return {
    event: 'document',
    timestamp: new Date().toISOString(),
    data: {
      action: data.action,
      documentId: data.documentId,
      name: data.name,
      type: data.type,
      expiryDate: data.expiryDate?.toISOString(),
      daysUntil: data.daysUntil,
      content: `Document ${data.action}: ${data.name}`,
    },
  };
}

/**
 * Check if webhook is configured and enabled
 */
export async function isWebhookEnabled(): Promise<boolean> {
  const config = await getWebhookConfig();
  return config !== null && config.enabled;
}

/**
 * Check if an event type is enabled for webhooks
 */
export async function isEventEnabled(eventType: string): Promise<boolean> {
  const config = await getWebhookConfig();
  if (!config || !config.enabled) {
    return false;
  }
  return config.events.includes(eventType);
}
