import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Category } from '@/entities/Category';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';
import { updateCategorySchema, validateBody } from '@/lib/validation';

/**
 * PATCH /api/admin/categories/:id
 * Update a system category (Admin only)
 */
export const PATCH = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');
    const userRole = headersList.get('x-user-role');

    if (!userId || userRole !== 'admin') {
      throw new AuthError('Admin access required');
    }

    const { id } = await context.params;
    const body = await req.json();
    const { name, color, icon } = validateBody(updateCategorySchema, body);

    const em = await getEM();
    const category = await em.findOne(Category, { id });

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    if (!category.isSystem) {
      throw new AuthError('Can only edit system categories via admin endpoint');
    }

    if (name !== undefined) category.name = name;
    if (color !== undefined) category.color = color;
    if (icon !== undefined && icon !== null) category.icon = icon;
    category.updatedAt = new Date();

    await em.persistAndFlush(category);

    return NextResponse.json({
      success: true,
      data: category,
    });
  }
);

/**
 * DELETE /api/admin/categories/:id
 * Delete a system category (Admin only)
 */
export const DELETE = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');
    const userRole = headersList.get('x-user-role');

    if (!userId || userRole !== 'admin') {
      throw new AuthError('Admin access required');
    }

    const { id } = await context.params;
    const em = await getEM();
    const category = await em.findOne(Category, { id });

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    if (!category.isSystem) {
      throw new AuthError('Can only delete system categories via admin endpoint');
    }

    await em.removeAndFlush(category);

    return NextResponse.json({
      success: true,
      message: 'System category deleted successfully',
    });
  }
);
