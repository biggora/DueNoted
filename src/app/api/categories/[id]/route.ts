import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { CategoryEntity } from '@/entities/Category.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { updateCategorySchema } from '@/lib/validation';
import { headers } from 'next/headers';
import { AppError, AuthError, NotFoundError } from '@/lib/errors';

/**
 * @swagger
 * /api/categories/{id}:
 *   patch:
 *     tags:
 *       - Categories
 *     summary: Update category
 *     description: Update a category. System categories can only be updated by admins.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Category ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               color:
 *                 type: string
 *               icon:
 *                 type: string
 *     responses:
 *       200:
 *         description: Category updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Category'
 *       404:
 *         description: Category not found
 *       403:
 *         description: Forbidden - Cannot modify system categories or not authorized
 *       401:
 *         description: Unauthorized
 */
export const PATCH = apiHandler(async (req: Request, { params }) => {
  const { id } = await params;
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId) {
    throw new AuthError();
  }

  const body = await req.json();
  const validatedData = updateCategorySchema.parse(body);

  const em = await getEM();
  const category = await em.findOne(CategoryEntity, { id });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  // Protection: Only owner or admin can update. System categories only by admin.
  if (category.isSystem && userRole !== 'admin') {
    throw new AppError(403, 'Cannot modify system categories');
  }

  if (!category.isSystem && category.user?.id !== userId && userRole !== 'admin') {
    throw new AppError(403, 'Not authorized to modify this category');
  }

  Object.assign(category, validatedData);
  await em.flush();

  return NextResponse.json({
    success: true,
    data: category,
  });
});

/**
 * @swagger
 * /api/categories/{id}:
 *   delete:
 *     tags:
 *       - Categories
 *     summary: Delete category
 *     description: Delete a category. System categories cannot be deleted.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Category ID
 *     responses:
 *       200:
 *         description: Category deleted successfully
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
 *         description: Category not found
 *       403:
 *         description: Forbidden - Cannot delete system categories or not authorized
 *       401:
 *         description: Unauthorized
 */
export const DELETE = apiHandler(async (_req: Request, { params }) => {
  const { id } = await params;
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();
  const category = await em.findOne(CategoryEntity, { id });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  // Protection: System categories cannot be deleted
  if (category.isSystem) {
    throw new AppError(403, 'System categories cannot be deleted');
  }

  if (category.user?.id !== userId && userRole !== 'admin') {
    throw new AppError(403, 'Not authorized to delete this category');
  }

  await em.remove(category).flush();

  return NextResponse.json({
    success: true,
    message: 'Category deleted successfully',
  });
});
