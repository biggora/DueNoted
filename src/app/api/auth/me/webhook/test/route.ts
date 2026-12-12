import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { z } from 'zod';
import { UserEntity } from '@/entities/User.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { AuthError, NotFoundError, ValidationError } from '@/lib/errors';
import { getUserWebhookTargets, sendTestWebhook } from '@/lib/webhook';

const testBodySchema = z.object({ id: z.string().min(1).optional() });

export const POST = apiHandler(async (request: Request) => {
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

  // The body is optional: without an id the first saved target is tested
  const body = await request.json().catch(() => ({}));
  const { id } = testBodySchema.parse(body ?? {});

  const targets = getUserWebhookTargets(user);
  const target = id ? targets.find((item) => item.id === id) : targets[0];

  if (id && !target) {
    throw new NotFoundError('Webhook');
  }

  if (!target?.url.trim()) {
    throw new ValidationError(
      'Webhook URL is not configured. Please configure your personal webhook URL first.'
    );
  }

  const result = await sendTestWebhook(undefined, {
    enabled: true,
    url: target.url,
    secret: target.secret,
    events: [...target.events],
    format: target.format,
  });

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
