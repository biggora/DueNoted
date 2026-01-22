import { Entity, Property } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';

@Entity()
export class AuthProvider extends BaseEntity {
  @Property({ type: 'string', unique: true })
  slug!: string; // e.g. 'google', 'custom-oidc'

  @Property({ type: 'string' })
  name!: string; // e.g. 'Google', 'Corporate SSO'

  @Property({ type: 'boolean', default: false })
  enabled: boolean = false;

  @Property({ type: 'string', nullable: true })
  iconUrl?: string;

  // OAuth / OIDC Config
  @Property({ type: 'string' })
  clientId!: string;

  @Property({ type: 'string' })
  clientSecret!: string;

  @Property({ type: 'string', nullable: true })
  issuerUrl?: string; // For OIDC types

  @Property({ type: 'string', nullable: true })
  authorizationUrl?: string; // Manual override or non-OIDC

  @Property({ type: 'string', nullable: true })
  tokenUrl?: string; // Manual override

  @Property({ type: 'string', nullable: true })
  userInfoUrl?: string; // Manual override

  @Property({ type: 'string', default: 'openid profile email' })
  scopes: string = 'openid profile email';
}
