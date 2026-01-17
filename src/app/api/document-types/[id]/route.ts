import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { DocumentType } from '@/entities/DocumentType';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError, NotFoundError } from '@/lib/errors';

export const DELETE = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const { id } = await context.params;
    const headersList = await headers();
    const userId = headersList.get('x-user-id');

    if (!userId) {
      throw new AuthError();
    }

    const em = await getEM();

    const docType = await em.findOne(DocumentType, { id, user: userId });

    if (!docType) {
      const systemType = await em.findOne(DocumentType, { id, isSystem: true });
      if (systemType) {
        throw new ValidationError('Cannot delete system document type');
      }
      throw new NotFoundError('Document type not found');
    }

    await em.removeAndFlush(docType);

    return NextResponse.json({ success: true, message: 'Document type deleted' });
  }
);
