import { Entity, Property, ManyToOne, type Rel } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';

@Entity()
export class PasswordResetToken extends BaseEntity {
  @Property()
  token!: string;

  @Property()
  expiresAt!: Date;

  @Property({ default: false })
  used: boolean = false;

  @ManyToOne('User')
  user!: Rel<User>;
}
