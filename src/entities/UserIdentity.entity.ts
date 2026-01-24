import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import { UserEntity } from './User.entity';

export class UserIdentityEntity extends BaseEntity {
  user!: UserEntity;
  provider!: string; // e.g., 'google', 'github', 'okta'
  providerId!: string; // The user's ID from the provider (sub)
  profileData?: Record<string, unknown>;
}

export const UserIdentitySchema = new EntitySchema<UserIdentityEntity>({
  class: UserIdentityEntity,
  tableName: 'user_identity',
  name: 'UserIdentityEntity',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    user: { kind: 'm:1', entity: 'UserEntity' },
    provider: { type: 'string' },
    providerId: { type: 'string' },
    profileData: { type: 'json', nullable: true },
  },
  uniques: [{ properties: ['provider', 'providerId'] }],
});
