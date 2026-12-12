import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity, UserRole } from '@/entities/User.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';
import { updateUserSchema, validateBody } from '@/lib/validation';
import { logAdminAction, AuditAction } from '@/lib/audit-logger';

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     security:
 *       - BearerAuth: []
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
    const user = await em.findOne(UserEntity, { id });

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
 *     security:
 *       - BearerAuth: []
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
    const adminUser = await em.findOne(UserEntity, { id: userId });
    const user = await em.findOne(UserEntity, { id });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const changes: string[] = [];

    if (email) {
      changes.push(`email: ${user.email} -> ${email}`);
      user.email = email;
    }
    if (name) {
      changes.push(`name: ${user.name} -> ${name}`);
      user.name = name;
    }
    if (role) {
      changes.push(`role: ${user.role} -> ${role}`);
      user.role = role === 'admin' ? UserRole.ADMIN : UserRole.USER;
    }
    if (locale) {
      changes.push(`locale: ${user.locale} -> ${locale}`);
      user.locale = locale;
    }
    if (theme) {
      changes.push(`theme: ${user.theme} -> ${theme}`);
      user.theme = theme;
    }
    if (currency) {
      changes.push(`currency: ${user.currency} -> ${currency}`);
      user.currency = currency;
    }
    if (password) {
      changes.push('password changed');
      const { hashPassword } = await import('@/lib/password');
      user.passwordHash = await hashPassword(password);
    }
    user.updatedAt = new Date();

    await em.persist(user).flush();

    // Log the admin action
    await logAdminAction(adminUser, AuditAction.USER_UPDATED, `Updated user: ${user.email}`, req, {
      entityType: 'User',
      entityId: user.id,
      metadata: {
        targetUserEmail: user.email,
        changes,
      },
    });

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
 *     security:
 *       - BearerAuth: []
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
    const adminUser = await em.findOne(UserEntity, { id: userId });
    const user = await em.findOne(UserEntity, { id });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const userEmail = user.email;
    const userIdToDelete = user.id;

    await em.remove(user).flush();

    // Log the admin action
    await logAdminAction(adminUser, AuditAction.USER_DELETED, `Deleted user: ${userEmail}`, req, {
      entityType: 'User',
      entityId: userIdToDelete,
      metadata: {
        targetUserEmail: userEmail,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully',
    });
  }
);
