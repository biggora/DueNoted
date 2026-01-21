import { Entity, Property, ManyToOne, type Rel } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';

@Entity()
export class PasswordResetToken extends BaseEntity {
  @Property({ type: 'string' })
  token!: string;

  @Property({ type: 'datetime' })
  expiresAt!: Date;

  @Property({ type: 'boolean', default: false })
  used: boolean = false;

  @ManyToOne('User')
  user!: Rel<User>;
}
