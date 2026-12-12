import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import {
  getSettingsByPrefix,
  setSettings,
  getEmailConfigSource,
  getReminderDefaults,
} from '@/lib/settings';
import { z } from 'zod';
import { WebhookFormats } from '@/config';
import { getEM } from '@/lib/db';
import { UserEntity } from '@/entities/User.entity';
import { logAdminAction, AuditAction } from '@/lib/audit-logger';

const updateSettingsSchema = z.object({
  smtp: z
    .object({
      enabled: z.boolean().optional(),
      host: z.string().optional(),
      port: z.coerce.number().int().min(1).max(65535).optional(),
      user: z.string().optional(),
      pass: z.string().optional(),
      from: z.string().email().or(z.literal('')).optional(),
      secure: z.boolean().optional(),
    })
    .optional(),
  webhook: z
    .object({
      enabled: z.boolean().optional(),
      url: z.string().url().or(z.literal('')).optional(),
      secret: z.string().optional(),
      events: z.array(z.string()).optional(),
      format: z.enum(WebhookFormats).optional(),
    })
    .optional(),
  apprise: z
    .object({
      enabled: z.boolean().optional(),
      url: z.string().url().or(z.literal('')).optional(),
      urls: z.string().optional(),
    })
    .optional(),
  reminderDefaults: z
    .object({
      subscription: z.object({
        leadTime: z.coerce.number().int().min(1).max(10).optional(),
        repeat: z.string().optional(),
      }),
      document: z.object({
        leadTime: z.string().optional(),
        repeat: z.string().optional(),
      }),
    })
    .optional(),
});

/**
 * @swagger
 * /api/admin/settings:
 *   get:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - Settings
 *     summary: Get admin settings
 *     description: Retrieve SMTP, webhook, and reminder defaults configuration. Admin access required.
 *     responses:
 *       200:
 *         description: Settings retrieved successfully
 *       401:
 *         description: Unauthorized - Admin access required
 */
export const GET = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  // Get SMTP settings
  const smtpSettings = await getSettingsByPrefix('smtp_');
  const webhookSettings = await getSettingsByPrefix('webhook_');
  const appriseSettings = await getSettingsByPrefix('apprise_');
  const emailSource = await getEmailConfigSource();
  const reminderDefaults = await getReminderDefaults();

  // Mask sensitive data
  const smtpUser = smtpSettings.user || '';
  const maskedUser = smtpUser ? smtpUser.replace(/(.{2}).*(@.*)/, '$1***$2') : '';

  return NextResponse.json({
    success: true,
    data: {
      smtp: {
        enabled: smtpSettings.enabled === 'true',
        host: smtpSettings.host || '',
        port: parseInt(smtpSettings.port || '587', 10),
        user: maskedUser,
        from: smtpSettings.from || '',
        secure: smtpSettings.secure === 'true',
        source: emailSource,
        hasPassword: !!smtpSettings.pass,
      },
      webhook: {
        enabled: webhookSettings.enabled === 'true',
        url: webhookSettings.url || '',
        hasSecret: !!webhookSettings.secret,
        events: (webhookSettings.events || 'reminder,subscription,document')
          .split(',')
          .map((e) => e.trim()),
        format: webhookSettings.format || 'auto',
      },
      apprise: {
        enabled: appriseSettings.enabled === 'true',
        url: appriseSettings.url || '',
        urls: appriseSettings.urls || '',
      },
      reminderDefaults,
    },
  });
});

/**
 * @swagger
 * /api/admin/settings:
 *   patch:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - Settings
 *     summary: Update admin settings
 *     description: Update SMTP, webhook, and/or reminder defaults configuration. Admin access required.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               smtp:
 *                 type: object
 *               webhook:
 *                 type: object
 *               reminderDefaults:
 *                 type: object
 *     responses:
 *       200:
 *         description: Settings updated successfully
 *       401:
 *         description: Unauthorized - Admin access required
 */
export const PATCH = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  const body = await req.json();
  const data = updateSettingsSchema.parse(body);

  const em = await getEM();
  const user = await em.findOne(UserEntity, { id: userId });

  const settingsToUpdate: Record<string, string> = {};
  const updatedCategories: string[] = [];

  // Process SMTP settings
  if (data.smtp) {
    if (data.smtp.enabled !== undefined) {
      settingsToUpdate['smtp_enabled'] = String(data.smtp.enabled);
    }
    if (data.smtp.host !== undefined) {
      settingsToUpdate['smtp_host'] = data.smtp.host;
    }
    if (data.smtp.port !== undefined) {
      settingsToUpdate['smtp_port'] = String(data.smtp.port);
    }
    if (data.smtp.user !== undefined) {
      settingsToUpdate['smtp_user'] = data.smtp.user;
    }
    // Only update password if provided (not empty)
    if (data.smtp.pass !== undefined && data.smtp.pass !== '') {
      settingsToUpdate['smtp_pass'] = data.smtp.pass;
    }
    if (data.smtp.from !== undefined) {
      settingsToUpdate['smtp_from'] = data.smtp.from;
    }
    if (data.smtp.secure !== undefined) {
      settingsToUpdate['smtp_secure'] = String(data.smtp.secure);
    }
    updatedCategories.push('SMTP');
  }

  // Process Webhook settings
  if (data.webhook) {
    if (data.webhook.enabled !== undefined) {
      settingsToUpdate['webhook_enabled'] = String(data.webhook.enabled);
    }
    if (data.webhook.url !== undefined) {
      settingsToUpdate['webhook_url'] = data.webhook.url;
    }
    // Only update secret if provided (not empty)
    if (data.webhook.secret !== undefined && data.webhook.secret !== '') {
      settingsToUpdate['webhook_secret'] = data.webhook.secret;
    }
    if (data.webhook.events !== undefined) {
      settingsToUpdate['webhook_events'] = data.webhook.events.join(',');
    }
    if (data.webhook.format !== undefined) {
      settingsToUpdate['webhook_format'] = data.webhook.format;
    }
    updatedCategories.push('Webhook');
  }

  // Process Apprise settings
  if (data.apprise) {
    if (data.apprise.enabled !== undefined) {
      settingsToUpdate['apprise_enabled'] = String(data.apprise.enabled);
    }
    if (data.apprise.url !== undefined) {
      settingsToUpdate['apprise_url'] = data.apprise.url;
    }
    if (data.apprise.urls !== undefined) {
      settingsToUpdate['apprise_urls'] = data.apprise.urls;
    }
    updatedCategories.push('Apprise');
  }

  // Process Reminder Defaults settings
  if (data.reminderDefaults) {
    if (data.reminderDefaults.subscription?.leadTime !== undefined) {
      settingsToUpdate['reminder_default_subscription_days_before'] = String(
        data.reminderDefaults.subscription.leadTime
      );
    }
    if (data.reminderDefaults.subscription?.repeat !== undefined) {
      settingsToUpdate['reminder_default_subscription_repeat'] =
        data.reminderDefaults.subscription.repeat;
    }
    if (data.reminderDefaults.document?.leadTime !== undefined) {
      settingsToUpdate['reminder_default_document_lead_time'] =
        data.reminderDefaults.document.leadTime;
    }
    if (data.reminderDefaults.document?.repeat !== undefined) {
      settingsToUpdate['reminder_default_document_repeat'] = data.reminderDefaults.document.repeat;
    }
    updatedCategories.push('Reminder Defaults');
  }

  if (Object.keys(settingsToUpdate).length > 0) {
    await setSettings(settingsToUpdate);

    // Log the admin action
    await logAdminAction(
      user,
      AuditAction.SETTINGS_UPDATED,
      `Updated settings: ${updatedCategories.join(', ')}`,
      req,
      {
        metadata: {
          categories: updatedCategories,
          settingKeys: Object.keys(settingsToUpdate),
        },
      }
    );
  }

  return NextResponse.json({
    success: true,
    message: 'Settings updated successfully',
  });
});
