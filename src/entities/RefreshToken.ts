import { Entity, ManyToOne, Property } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import { User } from './User';

@Entity()
export class RefreshToken extends BaseEntity {
  @Property({ type: 'string' })
  tokenHash!: string;

  @ManyToOne(() => User)
  user!: User;

  @Property({ type: 'datetime' })
  expiresAt!: Date;

  @Property({ type: 'boolean' })
  revoked: boolean = false;

  @Property({ type: 'string', nullable: true })
  replacedByTokenHash?: string;
}
