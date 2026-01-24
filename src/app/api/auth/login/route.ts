import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { UserEntity } from '@/entities/User.entity';
import { RefreshTokenEntity } from '@/entities/RefreshToken.entity';
import { comparePassword } from '@/lib/password';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import { validateBody, loginSchema } from '@/lib/validation';
import { apiHandler } from '@/lib/api-wrapper';
import { AuthError } from '@/lib/errors';
import { hashToken } from '@/lib/token';
import { cookies } from 'next/headers';
import { logAuthAction, AuditAction, AuditStatus, logSecurityEvent } from '@/lib/audit-logger';

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: User login
 *     description: Authenticates a user and returns tokens
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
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
 *       401:
 *         description: Invalid credentials
 */
export const POST = apiHandler(async (request: Request) => {
  const body = await request.json();
  const { email, password, remember } = validateBody(loginSchema, body);

  const em = await getEM();

  const user = await em.findOne(UserEntity, { email });
  if (!user) {
    // Log failed login attempt - user not found
    await logSecurityEvent(
      null,
      AuditAction.LOGIN_FAILED,
      `Failed login attempt for email: ${email}`,
      request,
      {
        status: AuditStatus.FAILURE,
        metadata: {
          email,
          reason: 'User not found',
        },
      }
    );
    throw new AuthError('Invalid credentials');
  }

  const isValid = await comparePassword(password, user.passwordHash);
  if (!isValid) {
    // Log failed login attempt - invalid password
    await logSecurityEvent(
      user,
      AuditAction.LOGIN_FAILED,
      `Failed login attempt for user: ${email}`,
      request,
      {
        status: AuditStatus.FAILURE,
        metadata: {
          email,
          userId: user.id,
          reason: 'Invalid password',
        },
      }
    );
    throw new AuthError('Invalid credentials');
  }

  const payload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = await signAccessToken(payload);

  const refreshTokenExpiresIn = remember ? '60d' : '7d';
  const refreshTokenExpiresAt = new Date(Date.now() + (remember ? 60 : 7) * 24 * 60 * 60 * 1000);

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

  const cookieStore = await cookies();
  cookieStore.set('token', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: remember ? 30 * 24 * 60 * 60 : 15 * 60, // 30 days or 15 mins
    path: '/',
  });

  cookieStore.set('refresh_token', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: remember ? 60 * 24 * 60 * 60 : 7 * 24 * 60 * 60, // 60 days or 7 days
    path: '/',
  });

  // Store remember state for the client to know if it should auto-refresh
  cookieStore.set('remember_me', remember ? 'true' : 'false', {
    httpOnly: false, // accessible by js
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: remember ? 60 * 24 * 60 * 60 : 7 * 24 * 60 * 60,
    path: '/',
  });

  // Log successful login
  await logAuthAction(user, AuditAction.LOGIN, `User logged in: ${email}`, request, {
    metadata: {
      remember,
    },
  });

  const { passwordHash: _, ...userWithoutPassword } = user;

  return NextResponse.json(
    {
      success: true,
      data: {
        user: userWithoutPassword,
        accessToken,
      },
    },
    { status: 200 }
  );
});
