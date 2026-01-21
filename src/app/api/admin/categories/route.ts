import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Category } from '@/entities/Category';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { createCategorySchema, validateBody } from '@/lib/validation';

/**
 * @swagger
 * /api/admin/categories:
 *   post:
 *     tags:
 *       - Admin
 *       - Categories
 *     summary: Create a system category
 *     description: Create a new system-wide category. Admin access required.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - color
 *             properties:
 *               name:
 *                 type: string
 *               color:
 *                 type: string
 *               icon:
 *                 type: string
 *     responses:
 *       201:
 *         description: Category created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Category'
 *       401:
 *         description: Unauthorized - Admin access required
 *       400:
 *         description: Validation error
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

export const PATCH = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  const { orders } = await req.json();

  if (!Array.isArray(orders)) {
    return NextResponse.json(
      { success: false, message: 'Invalid request: orders must be an array' },
      { status: 400 }
    );
  }

  const em = await getEM();

  for (const { id, sortOrder } of orders) {
    const category = await em.findOne(Category, { id });
    if (category) {
      category.sortOrder = sortOrder;
      category.updatedAt = new Date();
    }
  }

  await em.flush();

  return NextResponse.json({
    success: true,
    message: 'Categories reordered successfully',
  });
});
