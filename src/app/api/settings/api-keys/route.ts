import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { ApiKeyEntity, ApiKeyPermission } from '@/entities/ApiKey.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUser } from '@/lib/auth-helpers';
import { z } from 'zod';
import { validateBody } from '@/lib/validation';
import { generateApiKey } from '@/lib/api-key';
import { ForbiddenError } from '@/lib/errors';

const createApiKeySchema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
  permission: z.nativeEnum(ApiKeyPermission),
});

/**
 * @swagger
 * /api/settings/api-keys:
 *   get:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Settings
 *       - API Keys
 *     summary: List API keys
 *     description: List all API keys for the current user
 *     responses:
 *       200:
 *         description: API keys retrieved successfully
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async () => {
  const user = await getAuthenticatedUser();
  if (user.permission) {
    throw new ForbiddenError('API keys cannot be used to manage API keys');
  }
  const em = await getEM();

  const apiKeys = await em.find(
    ApiKeyEntity,
    { user: user.id },
    { orderBy: { createdAt: 'DESC' } }
  );

  return NextResponse.json({
    success: true,
    data: apiKeys.map((key) => ({
      id: key.id,
      name: key.name,
      prefix: key.prefix,
      permission: key.permission,
      lastUsedAt: key.lastUsedAt,
      createdAt: key.createdAt,
    })),
  });
});

/**
 * @swagger
 * /api/settings/api-keys:
 *   post:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Settings
 *       - API Keys
 *     summary: Create API key
 *     description: Create a new API key. The key will be returned only once.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - permission
 *             properties:
 *               name:
 *                 type: string
 *               permission:
 *                 type: string
 *                 enum: [read-only, sync, full-access]
 *     responses:
 *       201:
 *         description: API key created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/ApiKey'
 *                 key:
 *                   type: string
 *                   description: The plain API key (only returned once)
 */
export const POST = apiHandler(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (user.permission) {
    throw new ForbiddenError('API keys cannot be used to manage API keys');
  }
  const body = await req.json();
  const validatedData = validateBody(createApiKeySchema, body);

  const apiKey = await generateApiKey(validatedData.name, validatedData.permission, user.id);

  return NextResponse.json(
    {
      success: true,
      data: {
        id: apiKey.id,
        name: apiKey.name,
        prefix: apiKey.prefix,
        permission: apiKey.permission,
        lastUsedAt: apiKey.lastUsedAt,
        createdAt: apiKey.createdAt,
      },
      // Return the plain key so the user can copy it
      key: apiKey.plainKey,
    },
    { status: 201 }
  );
});
