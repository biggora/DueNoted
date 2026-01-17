import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { DocumentType } from '@/entities/DocumentType';
import { User } from '@/entities/User';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';

export const GET = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();

  const types = await em.find(
    DocumentType,
    {
      $or: [{ user: userId }, { isSystem: true }],
    },
    {
      orderBy: { name: 'ASC' },
    }
  );

  return NextResponse.json({ success: true, data: types });
});

export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const body = await req.json();
  const { name } = body;

  if (!name || typeof name !== 'string') {
    throw new ValidationError('Name is required');
  }

  const em = await getEM();

  const existing = await em.findOne(DocumentType, {
    name,
    $or: [{ user: userId }, { isSystem: true }],
  });

  if (existing) {
    throw new ValidationError('Document type already exists');
  }

  const docType = em.create(DocumentType, {
    name,
    user: em.getReference(User, userId),
    isSystem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await em.persistAndFlush(docType);

  return NextResponse.json({ success: true, data: docType });
});
