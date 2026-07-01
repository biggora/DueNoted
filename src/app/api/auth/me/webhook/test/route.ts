import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { UserEntity } from '@/entities/User.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { AuthError, NotFoundError, ValidationError } from '@/lib/errors';
import { sendTestWebhook } from '@/lib/webhook';

export const POST = apiHandler(async () => {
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

  const url = user.notificationWebhook?.url?.trim();
  if (!url) {
    throw new ValidationError(
      'Webhook URL is not configured. Please configure your personal webhook URL first.'
    );
  }

  const result = await sendTestWebhook(undefined, user.notificationWebhook);

  return NextResponse.json({
    success: true,
    data: {
      success: result.success,
      statusCode: result.statusCode,
      responseTime: result.responseTime,
      error: result.error,
    },
  });
});
