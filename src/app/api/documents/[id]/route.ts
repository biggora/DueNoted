import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { DocumentEntity } from '@/entities/Document.entity';
import { ReminderEntity } from '@/entities/Reminder.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { updateDocumentSchema } from '@/lib/validation';
import { headers } from 'next/headers';
import { AuthError, NotFoundError } from '@/lib/errors';

/**
 * @swagger
 * /api/documents/{id}:
 *   get:
 *     tags:
 *       - Documents
 *     summary: Get document details
 *     description: Get details of a specific document
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID
 *     responses:
 *       200:
 *         description: Document details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Document'
 *       404:
 *         description: Document not found
 *       401:
 *         description: Unauthorized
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
    const document = await em.findOne(DocumentEntity, { id, user: userId as string });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    return NextResponse.json({ success: true, data: document });
  }
);

/**
 * @swagger
 * /api/documents/{id}:
 *   patch:
 *     tags:
 *       - Documents
 *     summary: Update document
 *     description: Update a document
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *               documentNumber:
 *                 type: string
 *               issueDate:
 *                 type: string
 *                 format: date-time
 *               expiryDate:
 *                 type: string
 *                 format: date-time
 *               issuingAuthority:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Document updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Document'
 *       404:
 *         description: Document not found
 *       401:
 *         description: Unauthorized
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
    const document = await em.findOne(DocumentEntity, { id, user: userId as string });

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
 * @swagger
 * /api/documents/{id}:
 *   delete:
 *     tags:
 *       - Documents
 *     summary: Delete document
 *     description: Delete a document
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID
 *     responses:
 *       200:
 *         description: Document deleted successfully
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
 *         description: Document not found
 *       401:
 *         description: Unauthorized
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
    const document = await em.findOne(DocumentEntity, { id, user: userId as string });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    await em.nativeDelete(ReminderEntity, {
      entityType: 'document',
      entityId: id,
      user: userId as string,
    });
    await em.remove(document).flush();

    return NextResponse.json({ success: true, message: 'Document deleted' });
  }
);
