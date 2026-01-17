import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Reminder } from '@/entities/Reminder';
import { apiHandler } from '@/lib/api-wrapper';
import { updateReminderSchema } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';

/**
 * GET /api/reminders/:id
 */
export const GET = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const { id } = await context.params;
    const em = await getEM();
    const reminder = await em.findOne(Reminder, { id, user: userId as string });

    if (!reminder) {
      throw new NotFoundError('Reminder not found');
    }

    return NextResponse.json({ success: true, data: reminder });
  }
);

/**
 * PATCH /api/reminders/:id
 */
export const PATCH = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const { id } = await context.params;
    const body = await req.json();
    const validatedData = updateReminderSchema.parse(body);

    const em = await getEM();
    const reminder = await em.findOne(Reminder, { id, user: userId as string });

    if (!reminder) {
      throw new NotFoundError('Reminder not found');
    }

    Object.assign(reminder, validatedData);
    reminder.updatedAt = new Date();

    await em.flush();

    return NextResponse.json({ success: true, data: reminder });
  }
);

/**
 * DELETE /api/reminders/:id
 */
export const DELETE = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const { id } = await context.params;
    const em = await getEM();
    const reminder = await em.findOne(Reminder, { id, user: userId as string });

    if (!reminder) {
      throw new NotFoundError('Reminder not found');
    }

    await em.removeAndFlush(reminder);

    return NextResponse.json({ success: true, message: 'Reminder deleted' });
  }
);
