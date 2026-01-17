import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User } from '@/entities/User';
import { headers } from 'next/headers';
import { apiHandler } from '@/lib/api-wrapper';
import { AuthError, NotFoundError } from '@/lib/errors';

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
    },
  });
});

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
    },
  });
});
