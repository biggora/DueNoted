import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { AuthProviderEntity } from '@/entities/AuthProvider.entity';
import { z } from 'zod';
import { validateBody } from '@/lib/validation';

export const GET = apiHandler(async (_request: Request) => {
  const em = await getEM();
  const providers = await em.find(AuthProviderEntity, {}, { orderBy: { name: 'ASC' } });

  return NextResponse.json({
    success: true,
    data: providers,
  });
});

const createProviderSchema = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
  iconUrl: z.string().optional(),
  issuerUrl: z.string().optional(),
  authorizationUrl: z.string().optional(),
  tokenUrl: z.string().optional(),
  userInfoUrl: z.string().optional(),
  scopes: z.string().default('openid profile email'),
  enabled: z.boolean().default(true),
});

export const POST = apiHandler(async (request: Request) => {
  const body = await request.json();
  const data = validateBody(createProviderSchema, body);

  const em = await getEM();

  // Check slug uniqueness
  const existing = await em.findOne(AuthProviderEntity, { slug: data.slug });
  if (existing) {
    throw new Error('Provider with this slug already exists');
  }

  const provider = em.create(AuthProviderEntity, {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await em.persistAndFlush(provider);

  return NextResponse.json({
    success: true,
    data: provider,
    message: 'Provider created successfully',
  });
});

export const PUT = apiHandler(async (request: Request) => {
  const body = await request.json();
  const { id, ...updateData } = body;

  if (!id) throw new Error('ID Required');

  const em = await getEM();
  const provider = await em.findOne(AuthProviderEntity, { id });

  if (!provider) {
    throw new Error('Provider not found');
  }

  // If slug is changing, check uniqueness
  if (updateData.slug && updateData.slug !== provider.slug) {
    const existing = await em.findOne(AuthProviderEntity, { slug: updateData.slug });
    if (existing) throw new Error('Provider with this slug already exists');
  }

  Object.assign(provider, updateData);
  provider.updatedAt = new Date();

  await em.flush();

  return NextResponse.json({
    success: true,
    data: provider,
    message: 'Provider updated successfully',
  });
});

export const DELETE = apiHandler(async (request: Request) => {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) throw new Error('ID Required');

  const em = await getEM();
  const provider = await em.findOne(AuthProviderEntity, { id });

  if (!provider) {
    throw new Error('Provider not found');
  }

  await em.removeAndFlush(provider);

  return NextResponse.json({
    success: true,
    message: 'Provider deleted',
  });
});
