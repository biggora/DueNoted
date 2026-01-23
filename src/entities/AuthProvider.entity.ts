import { EntitySchema } from '@mikro-orm/core';
import { BaseEntityEntity, BaseProperties } from './BaseEntity.entity';

export class AuthProviderEntity extends BaseEntityEntity {
  slug!: string; // e.g. 'google', 'custom-oidc'
  name!: string; // e.g. 'Google', 'Corporate SSO'
  enabled: boolean = false;
  iconUrl?: string;

  // OAuth / OIDC Config
  clientId!: string;
  clientSecret!: string;
  issuerUrl?: string; // For OIDC types
  authorizationUrl?: string; // Manual override or non-OIDC
  tokenUrl?: string; // Manual override
  userInfoUrl?: string; // Manual override
  scopes: string = 'openid profile email';
}

export const AuthProviderSchema = new EntitySchema<AuthProviderEntity>({
  class: AuthProviderEntity,
  name: 'AuthProvider',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    slug: { type: 'string', unique: true },
    name: { type: 'string' },
    enabled: { type: 'boolean', default: false },
    iconUrl: { type: 'string', nullable: true },
    clientId: { type: 'string' },
    clientSecret: { type: 'string' },
    issuerUrl: { type: 'string', nullable: true },
    authorizationUrl: { type: 'string', nullable: true },
    tokenUrl: { type: 'string', nullable: true },
    userInfoUrl: { type: 'string', nullable: true },
    scopes: { type: 'string', default: 'openid profile email' },
  },
});
