import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { DocumentTypeEntity } from '@/entities/DocumentType.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUserWithScope } from '@/lib/auth-helpers';
import { ValidationError, NotFoundError } from '@/lib/errors';

/**
 * @swagger
 * /api/document-types/{id}:
 *   delete:
 *     tags:
 *       - Document Types
 *     summary: Delete document type
 *     description: Delete a custom document type. System document types cannot be deleted.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Document Type ID
 *     responses:
 *       200:
 *         description: Document type deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       404:
 *         description: Document type not found
 *       403:
 *         description: Forbidden - Cannot delete system document types
 *       401:
 *         description: Unauthorized
 */
export const DELETE = apiHandler(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const { id } = await context.params;
    const user = await getAuthenticatedUserWithScope('document-types:delete');
    const userId = user.id;

    const em = await getEM();

    const docType = await em.findOne(DocumentTypeEntity, { id, user: userId });

    if (!docType) {
      const systemType = await em.findOne(DocumentTypeEntity, { id, isSystem: true });
      if (systemType) {
        throw new ValidationError('Cannot delete system document type');
      }
      throw new NotFoundError('Document type not found');
    }

    await em.remove(docType).flush();

    return NextResponse.json({ success: true, message: 'Document type deleted' });
  }
);
