import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { CategoryEntity } from '@/entities/Category.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';
import { updateCategorySchema, validateBody } from '@/lib/validation';

/**
 * @swagger
 * /api/admin/categories/{id}:
 *   patch:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - Categories
 *     summary: Update a system category
 *     description: Update a system-wide category. Admin access required.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Category ID
 *     requestBody:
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
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Category not found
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
    const category = await em.findOne(CategoryEntity, { id });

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

    await em.persist(category).flush();

    return NextResponse.json({
      success: true,
      data: category,
    });
  }
);

/**
 * @swagger
 * /api/admin/categories/{id}:
 *   delete:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Admin
 *       - Categories
 *     summary: Delete a system category
 *     description: Delete a system-wide category. Admin access required.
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
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Category not found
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
    const category = await em.findOne(CategoryEntity, { id });

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    if (!category.isSystem) {
      throw new AuthError('Can only delete system categories via admin endpoint');
    }

    await em.remove(category).flush();

    return NextResponse.json({
      success: true,
      message: 'System category deleted successfully',
    });
  }
);
