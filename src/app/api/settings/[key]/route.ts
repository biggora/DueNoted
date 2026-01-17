import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Setting } from '@/entities/Setting';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';

/**
 * PATCH /api/settings/:key
 * Update a setting (Admin only)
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
    const { value, description } = body;

    const em = await getEM();
    const setting = await em.findOne(Setting, { key });

    if (!setting) {
      throw new NotFoundError('Setting not found');
    }

    if (value !== undefined) setting.value = value;
    if (description !== undefined) setting.description = description;
    setting.updatedAt = new Date();

    await em.persistAndFlush(setting);

    return NextResponse.json({
      success: true,
      data: setting,
    });
  }
);
