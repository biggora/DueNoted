import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import { UserEntity } from './User.entity';

export const ApiKeyPermission = {
  READ_ONLY: 'read-only',
  SYNC: 'sync',
  FULL_ACCESS: 'full-access',
} as const;

export type ApiKeyPermission = (typeof ApiKeyPermission)[keyof typeof ApiKeyPermission];

export class ApiKeyEntity extends BaseEntity {
  name!: string;

  /**
   * The first few characters of the key to display to the user
   */
  prefix!: string;

  /**
   * The hashed key using bcrypt or similar
   * We only store the hash of the key
   */
  keyHash!: string;

  permission: ApiKeyPermission = ApiKeyPermission.READ_ONLY;

  lastUsedAt?: Date;

  expiresAt?: Date;

  user!: UserEntity;

  plainKey?: string;
}

export const ApiKeySchema = new EntitySchema<ApiKeyEntity>({
  class: ApiKeyEntity,
  tableName: 'api_keys',
  name: 'ApiKeyEntity',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    name: { type: 'string' },
    prefix: { type: 'string' },
    keyHash: { type: 'string' },
    permission: { enum: true, items: () => ApiKeyPermission, default: ApiKeyPermission.READ_ONLY },
    lastUsedAt: { type: 'datetime', nullable: true },
    expiresAt: { type: 'datetime', nullable: true },
    user: { kind: 'm:1', entity: 'UserEntity' },
    plainKey: { type: 'string', persist: false },
  },
});
