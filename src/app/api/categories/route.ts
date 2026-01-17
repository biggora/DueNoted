import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Category } from '@/entities/Category';
import { apiHandler } from '@/lib/api-wrapper';
import { createCategorySchema } from '@/lib/validation';
import { headers } from 'next/headers';

/**
 * GET /api/categories
 * List categories for the current user and system categories
 */
export const GET = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const em = await getEM();

  // Find categories that are either system or belong to the user
  const categories = await em.find(
    Category,
    {
      $or: [{ isSystem: true }, { user: userId }],
    },
    {
      orderBy: { name: 'ASC' },
    }
  );

  return NextResponse.json({
    success: true,
    data: categories,
  });
});

/**
 * POST /api/categories
 * Create a new user-specific category
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const validatedData = createCategorySchema.parse(body);

  const em = await getEM();

  const category = em.create(Category, {
    ...validatedData,
    isSystem: false,
    user: userId,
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
