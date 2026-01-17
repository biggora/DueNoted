import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Setting } from '@/entities/Setting';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';

/**
 * GET /api/settings
 * List all settings (Admin only)
 */
export const GET = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  const em = await getEM();
  const settings = await em.find(Setting, {});

  return NextResponse.json({
    success: true,
    data: settings,
  });
});
