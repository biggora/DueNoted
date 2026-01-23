import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { CategoryEntity } from '@/entities/Category.entity';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { createCategorySchema } from '@/lib/validation';
import { getAuthenticatedUser } from '@/lib/auth-helpers';

/**
 * @swagger
 * /api/categories:
 *   get:
 *     tags:
 *       - Categories
 *     summary: List categories
 *     description: List system categories and user-created categories with usage counts
 *     responses:
 *       200:
 *         description: Categories retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       id: { type: string }
 *                       name: { type: string }
 *                       color: { type: string }
 *                       icon: { type: string }
 *                       isSystem: { type: boolean }
 *                       subscriptionCount: { type: number }
 *                       documentCount: { type: number }
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async () => {
  const user = await getAuthenticatedUser();
  const userId = user.id;

  const em = await getEM();

  // Find categories that are either system or belong to the user
  const categories = await em.find(
    CategoryEntity,
    {
      $or: [{ isSystem: true }, { user: userId }],
    },
    {
      orderBy: { sortOrder: 'ASC', name: 'ASC' },
    }
  );

  // Add usage counts
  const data = await Promise.all(
    categories.map(async (cat) => {
      const subscriptionCount = await em.count(SubscriptionEntity, {
        category: cat.id,
        user: userId,
        isArchived: false,
      });

      return {
        ...cat,
        subscriptionCount,
        documentCount: 0, // Documents don't use categories currently
      };
    })
  );

  return NextResponse.json({
    success: true,
    data,
  });
});

/**
 * @swagger
 * /api/categories:
 *   post:
 *     tags:
 *       - Categories
 *     summary: Create category
 *     description: Create a new user-specific category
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
 *         description: Unauthorized
 *       400:
 *         description: Validation error
 */
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { ForbiddenError } from '@/lib/errors';

export const POST = apiHandler(async (req: Request) => {
  const user = await getAuthenticatedUser();
  const userId = user.id;

  if (user.permission && user.permission === ApiKeyPermission.READ_ONLY) {
    throw new ForbiddenError('Read-only API key');
  }

  const body = await req.json();
  const validatedData = createCategorySchema.parse(body);

  const em = await getEM();

  const category = em.create(CategoryEntity, {
    ...validatedData,
    isSystem: false,
    user: userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as CategoryEntity);

  await em.persistAndFlush(category);

  return NextResponse.json(
    {
      success: true,
      data: category,
    },
    { status: 201 }
  );
});
