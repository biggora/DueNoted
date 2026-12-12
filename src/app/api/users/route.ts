import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity, UserRole } from '@/entities/User.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import { paginationSchema, validateQuery, createUserSchema, validateBody } from '@/lib/validation';
import { logAdminAction, AuditAction } from '@/lib/audit-logger';

/**
 * @swagger
 * /api/users:
 *   get:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Users
 *       - Admin
 *     summary: List all users
 *     description: Retrieve a paginated list of users. Admin access required.
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search query for name or email
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: createdAt
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: List of users retrieved successfully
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
 *                     $ref: '#/components/schemas/User'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: Unauthorized - Admin access required
 *       400:
 *         description: Validation error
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

  const filter: FilterQuery<UserEntity> = {};

  if (search) {
    filter.$or = [{ email: { $like: `%${search}%` } }, { name: { $like: `%${search}%` } }];
  }

  const [users, total] = await em.findAndCount(UserEntity, filter, {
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
 * @swagger
 * /api/users:
 *   post:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Users
 *       - Admin
 *     summary: Create a user
 *     description: Create a new user account manually. Admin access required.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *               name:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [user, admin]
 *               locale:
 *                 type: string
 *               theme:
 *                 type: string
 *               currency:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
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
 *       400:
 *         description: Validation error or user already exists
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
  const adminUser = await em.findOne(UserEntity, { id: userId });

  // Check if user already exists
  const existingUser = await em.findOne(UserEntity, { email });
  if (existingUser) {
    return NextResponse.json(
      { success: false, error: 'User with this email already exists' },
      { status: 400 }
    );
  }

  // Hash password
  const { hashPassword } = await import('@/lib/password');
  const passwordHash = await hashPassword(password);

  const user = em.create(UserEntity, {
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

  await em.persist(user).flush();

  // Log the admin action
  await logAdminAction(
    adminUser,
    AuditAction.USER_CREATED,
    `Created user: ${email} (${name})`,
    req,
    {
      entityType: 'User',
      entityId: user.id,
      metadata: {
        targetUserEmail: email,
        targetUserName: name,
        targetUserRole: role,
      },
    }
  );

  return NextResponse.json({ success: true, data: user }, { status: 201 });
});
