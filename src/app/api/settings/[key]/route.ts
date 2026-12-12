import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SettingEntity } from '@/entities/Setting.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';
import { updateSystemSettingSchema, validateBody } from '@/lib/validation';

/**
 * @swagger
 * /api/settings/{key}:
 *   patch:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - Settings
 *     summary: Update setting
 *     description: Update a system setting by key. Admin access required.
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *         description: Setting Key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               value:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Setting updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Setting'
 *       401:
 *         description: Unauthorized - Admin access required
 *       404:
 *         description: Setting not found
 */
export const PATCH = apiHandler(
  async (req: Request, context: { params: Promise<{ key: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');
    const userRole = headersList.get('x-user-role');

    if (!userId || userRole !== 'admin') {
      throw new AuthError('Admin access required');
    }

    const { key } = await context.params;
    const body = await req.json();
    const { value, description } = validateBody(updateSystemSettingSchema, body);

    const em = await getEM();
    const setting = await em.findOne(SettingEntity, { key });

    if (!setting) {
      throw new NotFoundError('Setting not found');
    }

    if (value !== undefined) setting.value = value;
    if (description !== undefined) setting.description = description;
    setting.updatedAt = new Date();

    await em.persist(setting).flush();

    return NextResponse.json({
      success: true,
      data: setting,
    });
  }
);
