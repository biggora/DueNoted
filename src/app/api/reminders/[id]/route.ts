import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { ReminderEntity } from '@/entities/Reminder.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { updateReminderSchema } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';

/**
 * @swagger
 * /api/reminders/{id}:
 *   get:
 *     tags:
 *       - Reminders
 *     summary: Get reminder details
 *     description: Get details of a specific reminder
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Reminder ID
 *     responses:
 *       200:
 *         description: Reminder details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Reminder'
 *       404:
 *         description: Reminder not found
 *       401:
 *         description: Unauthorized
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
    const reminder = await em.findOne(ReminderEntity, { id, user: userId as string });

    if (!reminder) {
      throw new NotFoundError('Reminder not found');
    }

    return NextResponse.json({ success: true, data: reminder });
  }
);

/**
 * @swagger
 * /api/reminders/{id}:
 *   patch:
 *     tags:
 *       - Reminders
 *     summary: Update reminder
 *     description: Update a reminder
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Reminder ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date-time
 *               isPaid:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Reminder updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Reminder'
 *       404:
 *         description: Reminder not found
 *       401:
 *         description: Unauthorized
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
    const reminder = await em.findOne(ReminderEntity, { id, user: userId as string });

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
 * @swagger
 * /api/reminders/{id}:
 *   delete:
 *     tags:
 *       - Reminders
 *     summary: Delete reminder
 *     description: Delete a reminder
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Reminder ID
 *     responses:
 *       200:
 *         description: Reminder deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       404:
 *         description: Reminder not found
 *       401:
 *         description: Unauthorized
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
    const reminder = await em.findOne(ReminderEntity, { id, user: userId as string });

    if (!reminder) {
      throw new NotFoundError('Reminder not found');
    }

    await em.remove(reminder).flush();

    return NextResponse.json({ success: true, message: 'Reminder deleted' });
  }
);
