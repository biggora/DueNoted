import { EntitySchema, type Rel } from '@mikro-orm/core';
import { BaseEntityEntity, BaseProperties } from './BaseEntity.entity';
import type { UserEntity } from './User.entity';

export class PasswordResetTokenEntity extends BaseEntityEntity {
  token!: string;
  expiresAt!: Date;
  used: boolean = false;
  user!: Rel<UserEntity>;
}

export const PasswordResetTokenSchema = new EntitySchema<PasswordResetTokenEntity>({
  class: PasswordResetTokenEntity,
  name: 'PasswordResetToken',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    token: { type: 'string' },
    expiresAt: { type: 'datetime' },
    used: { type: 'boolean', default: false },
    user: { kind: 'm:1', entity: 'User' },
  },
});
