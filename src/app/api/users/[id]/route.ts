import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User, UserRole } from '@/entities/User';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';
import { updateUserSchema, validateBody } from '@/lib/validation';

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     tags:
 *       - Users
 *       - Admin
 *     summary: Get user details
 *     description: Get detailed information about a user. Admin access required.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized - Admin access required
 *       404:
 *         description: User not found
 */
export const GET = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');
    const userRole = headersList.get('x-user-role');

    if (!userId || userRole !== 'admin') {
      throw new AuthError('Admin access required');
    }

    const { id } = await context.params;
    const em = await getEM();
    const user = await em.findOne(User, { id });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return NextResponse.json({
      success: true,
      data: user,
    });
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   patch:
 *     tags:
 *       - Users
 *       - Admin
 *     summary: Update user
 *     description: Update user details. Admin access required.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               name:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [user, admin]
 *               password:
 *                 type: string
 *               locale:
 *                 type: string
 *               theme:
 *                 type: string
 *               currency:
 *                 type: string
 *     responses:
 *       200:
 *         description: User updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized - Admin access required
 *       404:
 *         description: User not found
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
    const { email, name, role, locale, theme, currency, password } = validateBody(
      updateUserSchema,
      body
    );

    const em = await getEM();
    const user = await em.findOne(User, { id });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (email) user.email = email;
    if (name) user.name = name;
    if (role) user.role = role === 'admin' ? UserRole.ADMIN : UserRole.USER;
    if (locale) user.locale = locale;
    if (theme) user.theme = theme;
    if (currency) user.currency = currency;
    if (password) {
      const { hashPassword } = await import('@/lib/password');
      user.passwordHash = await hashPassword(password);
    }
    user.updatedAt = new Date();

    await em.persistAndFlush(user);

    return NextResponse.json({
      success: true,
      data: user,
    });
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     tags:
 *       - Users
 *       - Admin
 *     summary: Delete user
 *     description: Delete a user account. Admin access required.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User deleted successfully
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
 *         description: Unauthorized - Admin access required
 *       404:
 *         description: User not found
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
    const user = await em.findOne(User, { id });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    await em.removeAndFlush(user);

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully',
    });
  }
);
