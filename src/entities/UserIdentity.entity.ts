import { EntitySchema } from '@mikro-orm/core';
import { BaseEntityEntity, BaseProperties } from './BaseEntity.entity';
import { UserEntity } from './User.entity';

export class UserIdentityEntity extends BaseEntityEntity {
  user!: UserEntity;
  provider!: string; // e.g., 'google', 'github', 'okta'
  providerId!: string; // The user's ID from the provider (sub)
  profileData?: Record<string, unknown>;
}

export const UserIdentitySchema = new EntitySchema<UserIdentityEntity>({
  class: UserIdentityEntity,
  name: 'UserIdentity',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    user: { kind: 'm:1', entity: 'User' },
    provider: { type: 'string' },
    providerId: { type: 'string' },
    profileData: { type: 'json', nullable: true },
  },
  uniques: [{ properties: ['provider', 'providerId'] }],
});
