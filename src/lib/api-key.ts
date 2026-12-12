import { randomBytes } from 'crypto';
import bcrypt from 'bcrypt';
import { getEM } from './db';
import { logger } from '@/lib/logger';
import { ApiKeyEntity, ApiKeyPermission } from '@/entities/ApiKey.entity';
import { UserEntity } from '@/entities/User.entity';

export const generateApiKey = async (
  name: string,
  permission: ApiKeyPermission,
  userId: string
) => {
  const em = await getEM();
  const user = await em.findOne(UserEntity, { id: userId });
  if (!user) throw new Error('User not found');

  // Generate a random key (sk_ + 48 hex chars = 51 chars total)
  const plainKey = `sk_${randomBytes(24).toString('hex')}`;
  const keyHash = await bcrypt.hash(plainKey, 10);
  // Store the first 7 bits (sk_ + first 4 chars) as prefix for quick lookups
  const prefix = plainKey.substring(0, 7);

  const apiKey = em.create(ApiKeyEntity, {
    name,
    prefix,
    keyHash,
    permission,
    user,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  apiKey.plainKey = plainKey;

  await em.persist(apiKey).flush();
  return apiKey;
};

export const validateApiKey = async (
  key: string
): Promise<{ userId: string; role: string; permission: ApiKeyPermission } | null> => {
  const prefix = key.substring(0, 7);
  const em = await getEM();

  // Find keys with matching prefix to minimize bcrypt comparisons
  const apiKeys = await em.find(ApiKeyEntity, { prefix }, { populate: ['user'] });

  for (const apiKey of apiKeys) {
    if (apiKey.expiresAt && apiKey.expiresAt.getTime() <= Date.now()) continue;

    const isValid = await bcrypt.compare(key, apiKey.keyHash);
    if (isValid) {
      // Fail closed: a falsy/unknown permission would otherwise look like a JWT session.
      if (!Object.values(ApiKeyPermission).includes(apiKey.permission)) {
        logger.warn({ apiKeyId: apiKey.id }, 'API key has invalid permission, rejecting');
        return null;
      }

      // Update last used time
      apiKey.lastUsedAt = new Date();
      await em.flush();

      return {
        userId: apiKey.user.id,
        role: apiKey.user.role,
        permission: apiKey.permission,
      };
    }
  }

  return null;
};
