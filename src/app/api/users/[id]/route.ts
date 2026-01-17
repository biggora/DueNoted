import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User, UserRole } from '@/entities/User';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';
import { updateUserSchema, validateBody } from '@/lib/validation';

/**
 * GET /api/users/:id
 * Get user details (Admin only)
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
 * PATCH /api/users/:id
 * Update user (Admin only)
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
 * DELETE /api/users/:id
 * Delete user (Admin only)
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
