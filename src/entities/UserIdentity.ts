import { Entity, Property, ManyToOne, Unique } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import { User } from './User';

@Entity()
@Unique({ properties: ['provider', 'providerId'] })
export class UserIdentity extends BaseEntity {
  @ManyToOne(() => User)
  user!: User;

  @Property({ type: 'string' })
  provider!: string; // e.g., 'google', 'github', 'okta'

  @Property({ type: 'string' })
  providerId!: string; // The user's ID from the provider (sub)

  @Property({ type: 'json', nullable: true })
  profileData?: Record<string, unknown>;
}
