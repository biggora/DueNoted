import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SettingEntity } from '@/entities/Setting.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';

/**
 * @swagger
 * /api/settings:
 *   get:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - Settings
 *     summary: List settings
 *     description: List all system settings. Admin access required.
 *     responses:
 *       200:
 *         description: Settings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Setting'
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

  const em = await getEM();
  const settings = await em.find(SettingEntity, {});

  return NextResponse.json({
    success: true,
    data: settings,
  });
});
