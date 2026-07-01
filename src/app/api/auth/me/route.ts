import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity } from '@/entities/User.entity';
import { headers } from 'next/headers';
import { apiHandler } from '@/lib/api-wrapper';
import { AuthError, NotFoundError } from '@/lib/errors';
import { updateMeSchema, validateBody } from '@/lib/validation';
import { sanitizeNotificationWebhook } from '@/lib/webhook';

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
    notificationWebhook: sanitizeNotificationWebhook(user.notificationWebhook),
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

  await em.flush();

  return NextResponse.json({
    success: true,
    data: buildMeResponse(user),
  });
});
