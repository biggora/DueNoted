import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity, UserRole } from '@/entities/User.entity';
import { RefreshTokenEntity } from '@/entities/RefreshToken.entity';
import { hashPassword } from '@/lib/password';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import { validateBody, registerSchema } from '@/lib/validation';
import { apiHandler } from '@/lib/api-wrapper';
import { AppError } from '@/lib/errors';
import { hashToken } from '@/lib/token';
import { cookies } from 'next/headers';
import { UserThemes } from '@/config';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/lib/constants';
import { logAuthAction, AuditAction } from '@/lib/audit-logger';

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     tags:
 *       - Auth
 *     summary: User registration
 *     description: Register a new user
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
 *                 minLength: 6
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     email:
 *                       type: string
 *                     name:
 *                       type: string
 *                     role:
 *                       type: string
 *                 accessToken:
 *                   type: string
 *       409:
 *         description: User already exists
 */
export const POST = apiHandler(async (request: Request) => {
  const body = await request.json();
  const { email, password, name } = validateBody(registerSchema, body);

  const em = await getEM();

  // Check if user exists
  const existingUser = await em.findOne(UserEntity, { email });
  if (existingUser) {
    throw new AppError(409, 'User already exists', 'USER_EXISTS');
  }

  const userCount = await em.count(UserEntity, {});
  const role = userCount === 0 ? UserRole.ADMIN : UserRole.USER;

  const passwordHash = await hashPassword(password);

  const user = em.create(UserEntity, {
    email,
    passwordHash,
    name,
    role,
    locale: DEFAULT_LOCALE,
    theme: UserThemes.SYSTEM,
    currency: DEFAULT_CURRENCY,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await em.persist(user).flush();

  const payload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = await signAccessToken(payload);

  const refreshTokenExpiresIn = '7d'; // Default for registration
  const refreshTokenExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const refreshToken = await signRefreshToken(payload, refreshTokenExpiresIn);

  // Store refresh token in DB
  const tokenHash = hashToken(refreshToken);
  const refreshTokenEntity = em.create(RefreshTokenEntity, {
    tokenHash,
    user,
    expiresAt: refreshTokenExpiresAt,
    revoked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await em.persist(refreshTokenEntity).flush();

  // Set cookies
  const cookieStore = await cookies();
  cookieStore.set('token', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 15 * 60, // 15 mins
    path: '/',
  });

  cookieStore.set('refresh_token', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  });

  // Log user registration
  await logAuthAction(
    user,
    AuditAction.REGISTER,
    `New user registered: ${email} (${name})`,
    request,
    {
      entityType: 'User',
      entityId: user.id,
      metadata: {
        email,
        name,
      },
    }
  );

  // Webhook targets (and their secrets) are served only by the sanitized /api/auth/me.
  const {
    passwordHash: _passwordHash,
    notificationWebhook: _notificationWebhook,
    notificationWebhooks: _notificationWebhooks,
    ...userWithoutPassword
  } = user;

  return NextResponse.json(
    {
      success: true,
      data: {
        user: userWithoutPassword,
        accessToken,
      },
    },
    { status: 201 }
  );
});
