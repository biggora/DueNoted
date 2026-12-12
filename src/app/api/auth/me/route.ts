import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity } from '@/entities/User.entity';
import { headers } from 'next/headers';
import { apiHandler } from '@/lib/api-wrapper';
import { AuthError, NotFoundError } from '@/lib/errors';
import { updateMeSchema, validateBody } from '@/lib/validation';
import {
  getUserWebhookTargets,
  sanitizeNotificationWebhook,
  sanitizeWebhookTargets,
} from '@/lib/webhook';

function buildMeResponse(user: UserEntity) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    locale: user.locale,
    theme: user.theme,
    currency: user.currency,
    defaultReminderDays: user.defaultReminderDays || [30, 7, 1],
    defaultSubscriptionReminder: user.defaultSubscriptionReminder || {
      leadTime: 3,
      repeat: 'once_daily',
    },
    defaultDocumentReminder: user.defaultDocumentReminder || { leadTime: '3m', repeat: 'weekly' },
    // Deprecated: superseded by `notificationWebhooks`, kept for older API clients.
    notificationWebhook: sanitizeNotificationWebhook(user.notificationWebhook),
    notificationWebhooks: sanitizeWebhookTargets(getUserWebhookTargets(user)),
  };
}

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     tags:
 *       - Auth
 *       - User
 *     summary: Get current user
 *     description: Retrieve details of the currently authenticated user
 *     responses:
 *       200:
 *         description: User details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
export const GET = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();
  const user = await em.findOne(UserEntity, { id: userId });

  if (!user) {
    throw new NotFoundError('User');
  }

  return NextResponse.json({
    success: true,
    data: buildMeResponse(user),
  });
});

/**
 * @swagger
 * /api/auth/me:
 *   patch:
 *     tags:
 *       - Auth
 *       - User
 *     summary: Update current user
 *     description: Update details of the currently authenticated user
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               locale:
 *                 type: string
 *               theme:
 *                 type: string
 *               currency:
 *                 type: string
 *               defaultReminderDays:
 *                 type: array
 *                 items:
 *                   type: number
 *     responses:
 *       200:
 *         description: User updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
export const PATCH = apiHandler(async (request: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();
  const user = await em.findOne(UserEntity, { id: userId });

  if (!user) {
    throw new NotFoundError('User');
  }

  const body = await request.json();
  const validatedData = validateBody(updateMeSchema, body);

  // Update allowed fields
  if (validatedData.name !== undefined) user.name = validatedData.name;
  if (validatedData.locale !== undefined) user.locale = validatedData.locale;
  if (validatedData.theme !== undefined) user.theme = validatedData.theme;
  if (validatedData.currency !== undefined) user.currency = validatedData.currency;
  if (validatedData.defaultReminderDays !== undefined)
    user.defaultReminderDays = validatedData.defaultReminderDays;
  if (validatedData.defaultSubscriptionReminder !== undefined)
    user.defaultSubscriptionReminder = validatedData.defaultSubscriptionReminder;
  if (validatedData.defaultDocumentReminder !== undefined)
    user.defaultDocumentReminder = validatedData.defaultDocumentReminder;
  if (validatedData.notificationWebhook !== undefined) {
    const existingSecret = user.notificationWebhook?.secret;
    const nextSecret =
      validatedData.notificationWebhook.secret === undefined ||
      validatedData.notificationWebhook.secret === ''
        ? existingSecret
        : validatedData.notificationWebhook.secret;

    user.notificationWebhook = {
      enabled: validatedData.notificationWebhook.enabled,
      url: validatedData.notificationWebhook.url?.trim() || '',
      ...(nextSecret ? { secret: nextSecret } : {}),
      events: validatedData.notificationWebhook.events,
    };
  }

  if (validatedData.notificationWebhooks !== undefined) {
    // Secrets are never sent to clients: keep the stored one for the target with the same id
    // unless a new one is provided; null clears it.
    const existingSecrets = new Map(
      getUserWebhookTargets(user).map((target) => [target.id, target.secret])
    );

    user.notificationWebhooks = validatedData.notificationWebhooks.map((target) => {
      const id = target.id || crypto.randomUUID();
      const secret =
        target.secret === undefined || target.secret === ''
          ? existingSecrets.get(id)
          : target.secret;

      return {
        id,
        name: target.name,
        enabled: target.enabled,
        url: target.url,
        ...(secret ? { secret } : {}),
        format: target.format,
        events: target.events,
      };
    });
    // The list replaces the legacy single webhook
    user.notificationWebhook = null;
  }

  await em.flush();

  return NextResponse.json({
    success: true,
    data: buildMeResponse(user),
  });
});
