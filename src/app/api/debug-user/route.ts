import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth-helpers';
import { apiHandler } from '@/lib/api-wrapper';

export const GET = apiHandler(async () => {
  const user = await getAuthenticatedUser();
  return NextResponse.json({ success: true, user });
});
