import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Category } from '@/entities/Category';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { createCategorySchema, validateBody } from '@/lib/validation';

/**
 * POST /api/admin/categories
 * Create a new system category (Admin only)
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  const body = await req.json();
  const { name, color, icon } = validateBody(createCategorySchema, body);

  const em = await getEM();

  const category = em.create(Category, {
    name,
    color,
    icon: icon || null,
    isSystem: true,
    user: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as Category);

  await em.persistAndFlush(category);

  return NextResponse.json(
    {
      success: true,
      data: category,
    },
    { status: 201 }
  );
});
