import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { Document } from '@/entities/Document';
import { apiHandler } from '@/lib/api-wrapper';
import { updateDocumentSchema } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';

/**
 * GET /api/documents/:id
 * Get document details
 */
export const GET = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const { id } = await context.params;
    const em = await getEM();
    const document = await em.findOne(Document, { id, user: userId as string });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    return NextResponse.json({ success: true, data: document });
  }
);

/**
 * PATCH /api/documents/:id
 * Update document
 */
export const PATCH = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const { id } = await context.params;
    const body = await req.json();
    const validatedData = updateDocumentSchema.parse(body);

    const em = await getEM();
    const document = await em.findOne(Document, { id, user: userId as string });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    Object.assign(document, validatedData);
    document.updatedAt = new Date();

    await em.flush();

    return NextResponse.json({ success: true, data: document });
  }
);

/**
 * DELETE /api/documents/:id
 * Delete document
 */
export const DELETE = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const { id } = await context.params;
    const em = await getEM();
    const document = await em.findOne(Document, { id, user: userId as string });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    await em.removeAndFlush(document);

    return NextResponse.json({ success: true, message: 'Document deleted' });
  }
);
