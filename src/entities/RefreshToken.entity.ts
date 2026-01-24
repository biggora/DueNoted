import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import { UserEntity } from './User.entity';

export class RefreshTokenEntity extends BaseEntity {
  tokenHash!: string;
  user!: UserEntity;
  expiresAt!: Date;
  revoked: boolean = false;
  replacedByTokenHash?: string;
}

export const RefreshTokenSchema = new EntitySchema<RefreshTokenEntity>({
  class: RefreshTokenEntity,
  tableName: 'refresh_token',
  name: 'RefreshTokenEntity',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    tokenHash: { type: 'string' },
    user: { kind: 'm:1', entity: 'UserEntity' },
    expiresAt: { type: 'datetime' },
    revoked: { type: 'boolean', default: false },
    replacedByTokenHash: { type: 'string', nullable: true },
  },
});
