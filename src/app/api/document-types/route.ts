import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { DocumentTypeEntity } from '@/entities/DocumentType.entity';
import { UserEntity } from '@/entities/User.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUserWithScope } from '@/lib/auth-helpers';
import { ValidationError } from '@/lib/errors';

/**
 * @swagger
 * /api/document-types:
 *   get:
 *     tags:
 *       - Document Types
 *     summary: List document types
 *     description: List system and user-defined document types
 *     responses:
 *       200:
 *         description: Document types retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DocumentType'
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async () => {
  const user = await getAuthenticatedUserWithScope('document-types:read');
  const userId = user.id;

  const em = await getEM();

  const types = await em.find(
    DocumentTypeEntity,
    {
      $or: [{ user: userId }, { isSystem: true }],
    },
    {
      orderBy: { name: 'ASC' },
    }
  );

  return NextResponse.json({ success: true, data: types });
});

/**
 * @swagger
 * /api/document-types:
 *   post:
 *     tags:
 *       - Document Types
 *     summary: Create document type
 *     description: Create a new custom document type
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Document type created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/DocumentType'
 *       401:
 *         description: Unauthorized
 *       400:
 *         description: Validation error
 */
export const POST = apiHandler(async (req: Request) => {
  const user = await getAuthenticatedUserWithScope('document-types:create');
  const userId = user.id;

  const body = await req.json();
  const { name } = body;

  if (!name || typeof name !== 'string') {
    throw new ValidationError('Name is required');
  }

  const em = await getEM();

  const existing = await em.findOne(DocumentTypeEntity, {
    name,
    $or: [{ user: userId }, { isSystem: true }],
  });

  if (existing) {
    throw new ValidationError('Document type already exists');
  }

  const docType = em.create(DocumentTypeEntity, {
    name,
    user: em.getReference(UserEntity, userId),
    isSystem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await em.persist(docType).flush();

  return NextResponse.json({ success: true, data: docType });
});
