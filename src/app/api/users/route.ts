import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User, UserRole } from '@/entities/User';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import { paginationSchema, validateQuery, createUserSchema, validateBody } from '@/lib/validation';

/**
 * GET /api/users
 * List all users (Admin only)
 */
export const GET = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  const { searchParams } = new URL(req.url);
  const { page, limit, search } = validateQuery(paginationSchema, searchParams);
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? QueryOrder.ASC : QueryOrder.DESC;

  const em = await getEM();

  const filter: FilterQuery<User> = {};

  if (search) {
    filter.$or = [{ email: { $like: `%${search}%` } }, { name: { $like: `%${search}%` } }];
  }

  const [users, total] = await em.findAndCount(User, filter, {
    limit,
    offset: (page - 1) * limit,
    orderBy: { [sortBy]: sortOrder },
  });

  return NextResponse.json({
    success: true,
    data: users,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * POST /api/users
 * Create a new user (Admin only)
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');
  const userRole = headersList.get('x-user-role');

  if (!userId || userRole !== 'admin') {
    throw new AuthError('Admin access required');
  }

  const body = await req.json();
  const { email, password, name, role, locale, theme, currency } = validateBody(
    createUserSchema,
    body
  );

  const em = await getEM();

  // Check if user already exists
  const existingUser = await em.findOne(User, { email });
  if (existingUser) {
    return NextResponse.json(
      { success: false, error: 'User with this email already exists' },
      { status: 400 }
    );
  }

  // Hash password
  const { hashPassword } = await import('@/lib/password');
  const passwordHash = await hashPassword(password);

  const user = em.create(User, {
    email,
    passwordHash,
    name,
    role: role === 'admin' ? UserRole.ADMIN : UserRole.USER,
    locale,
    theme,
    currency,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await em.persistAndFlush(user);

  return NextResponse.json({ success: true, data: user }, { status: 201 });
});
