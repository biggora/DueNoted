import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken, signAccessToken } from '@/lib/jwt';

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refresh_token')?.value;

  if (!refreshToken) {
    return NextResponse.json({ error: 'No refresh token provided' }, { status: 401 });
  }

  const payload = await verifyToken(refreshToken);

  if (!payload) {
    return NextResponse.json({ error: 'Invalid refresh token' }, { status: 401 });
  }

  // Issue new access token
  const newAccessToken = await signAccessToken({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  });

  // Update cookie
  cookieStore.set('token', newAccessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 15 * 60, // 15 mins
    path: '/',
  });

  return NextResponse.json({ accessToken: newAccessToken });
}
