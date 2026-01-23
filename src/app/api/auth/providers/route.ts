import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { AuthProviderEntity } from '@/entities/AuthProvider.entity';

export const GET = apiHandler(async () => {
  const em = await getEM();
  const providers = await em.find(
    AuthProviderEntity,
    { enabled: true },
    { fields: ['name', 'slug', 'iconUrl', 'id'] }
  );

  return NextResponse.json({
    success: true,
    data: providers,
  });
});
