import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { User, UserRole } from '@/entities/User';
import { hashPassword } from '@/lib/password';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import { validateBody, registerSchema } from '@/lib/validation';
import { cookies } from 'next/headers';
import { UserThemes } from '@/config';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/lib/constants';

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
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, name } = validateBody(registerSchema, body);

    const em = await getEM();

    // Check if user exists
    const existingUser = await em.findOne(User, { email });
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const user = em.create(User, {
      email,
      passwordHash,
      name,
      role: UserRole.USER,
      locale: DEFAULT_LOCALE,
      theme: UserThemes.SYSTEM,
      currency: DEFAULT_CURRENCY,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await em.persistAndFlush(user);

    const payload = { userId: user.id, email: user.email, role: user.role };
    const accessToken = await signAccessToken(payload);
    const refreshToken = await signRefreshToken(payload);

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

    const { passwordHash: _, ...userWithoutPassword } = user;

    return NextResponse.json(
      {
        user: userWithoutPassword,
        accessToken,
      },
      { status: 201 }
    );
  } catch (error) {
    // Check for Zod error structure roughly
    if (error && typeof error === 'object' && 'issues' in error) {
      return NextResponse.json({ error: 'Validation Error', details: error }, { status: 400 });
    }
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
