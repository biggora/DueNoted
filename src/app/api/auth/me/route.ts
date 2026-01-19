import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User } from '@/entities/User';
import { headers } from 'next/headers';
import { apiHandler } from '@/lib/api-wrapper';
import { AuthError, NotFoundError } from '@/lib/errors';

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
  const user = await em.findOne(User, { id: userId });

  if (!user) {
    throw new NotFoundError('User');
  }

  return NextResponse.json({
    success: true,
    data: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      locale: user.locale,
      theme: user.theme,
      currency: user.currency,
      defaultReminderDays: user.defaultReminderDays || [30, 7, 1],
      defaultSubscriptionReminder: user.defaultSubscriptionReminder || {
        daysBefore: 3,
        repeat: 'once_daily',
      },
      defaultDocumentReminder: user.defaultDocumentReminder || { leadTime: '3m', repeat: 'weekly' },
    },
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
  const user = await em.findOne(User, { id: userId });

  if (!user) {
    throw new NotFoundError('User');
  }

  const body = await request.json();

  // Update allowed fields
  if (body.name !== undefined) user.name = body.name;
  if (body.locale !== undefined) user.locale = body.locale;
  if (body.theme !== undefined) user.theme = body.theme;
  if (body.currency !== undefined) user.currency = body.currency;
  if (body.defaultReminderDays !== undefined) user.defaultReminderDays = body.defaultReminderDays;
  if (body.defaultSubscriptionReminder !== undefined)
    user.defaultSubscriptionReminder = body.defaultSubscriptionReminder;
  if (body.defaultDocumentReminder !== undefined)
    user.defaultDocumentReminder = body.defaultDocumentReminder;

  await em.flush();

  return NextResponse.json({
    success: true,
    data: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      locale: user.locale,
      theme: user.theme,
      currency: user.currency,
      defaultReminderDays: user.defaultReminderDays || [30, 7, 1],
      defaultSubscriptionReminder: user.defaultSubscriptionReminder || {
        daysBefore: 3,
        repeat: 'once_daily',
      },
      defaultDocumentReminder: user.defaultDocumentReminder || { leadTime: '3m', repeat: 'weekly' },
    },
  });
});
