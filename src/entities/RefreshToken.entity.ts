import { EntitySchema } from '@mikro-orm/core';
import { BaseEntityEntity, BaseProperties } from './BaseEntity.entity';
import { UserEntity } from './User.entity';

export class RefreshTokenEntity extends BaseEntityEntity {
  tokenHash!: string;
  user!: UserEntity;
  expiresAt!: Date;
  revoked: boolean = false;
  replacedByTokenHash?: string;
}

export const RefreshTokenSchema = new EntitySchema<RefreshTokenEntity>({
  class: RefreshTokenEntity,
  name: 'RefreshToken',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    tokenHash: { type: 'string' },
    user: { kind: 'm:1', entity: 'User' },
    expiresAt: { type: 'datetime' },
    revoked: { type: 'boolean', default: false },
    replacedByTokenHash: { type: 'string', nullable: true },
  },
});
