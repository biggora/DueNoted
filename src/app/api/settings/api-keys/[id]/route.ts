import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { ApiKeyEntity } from '@/entities/ApiKey.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { getAuthenticatedUser } from '@/lib/auth-helpers';
import { NotFoundError, ForbiddenError } from '@/lib/errors';

/**
 * @swagger
 * /api/settings/api-keys/{id}:
 *   delete:
 *     security:
 *       - BearerAuth: []
 *     tags:
 *       - Settings
 *       - API Keys
 *     summary: Delete API key
 *     description: Revoke an API key
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: API key deleted successfully
 *       404:
 *         description: API key not found
 */
export const DELETE = apiHandler(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const user = await getAuthenticatedUser();
    if (user.permission) {
      throw new ForbiddenError('API keys cannot be used to manage API keys');
    }
    const em = await getEM();

    const apiKey = await em.findOne(ApiKeyEntity, { id });

    if (!apiKey) {
      throw new NotFoundError('API Key');
    }

    if (apiKey.user.id !== user.id) {
      throw new ForbiddenError();
    }

    await em.remove(apiKey).flush();

    return NextResponse.json({
      success: true,
      message: 'API key deleted successfully',
    });
  }
);
