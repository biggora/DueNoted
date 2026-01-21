import { Entity, ManyToOne, Property } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import { User } from './User';

@Entity()
export class RefreshToken extends BaseEntity {
  @Property()
  tokenHash!: string;

  @ManyToOne(() => User)
  user!: User;

  @Property()
  expiresAt!: Date;

  @Property()
  revoked: boolean = false;

  @Property({ nullable: true })
  replacedByTokenHash?: string;
}
