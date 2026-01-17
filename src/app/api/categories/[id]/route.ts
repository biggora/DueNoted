import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Category } from '@/entities/Category';
import { apiHandler } from '@/lib/api-wrapper';
import { updateCategorySchema } from '@/lib/validation';
import { headers } from 'next/headers';
import { AppError, AuthError, NotFoundError } from '@/lib/errors';

/**
 * PATCH /api/categories/:id
 * Update a category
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
  const category = await em.findOne(Category, { id });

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
 * DELETE /api/categories/:id
 * Delete a category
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
  const category = await em.findOne(Category, { id });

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

  await em.removeAndFlush(category);

  return NextResponse.json({
    success: true,
    message: 'Category deleted successfully',
  });
});
