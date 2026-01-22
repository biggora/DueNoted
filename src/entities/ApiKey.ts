import { Entity, Property, Enum, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import { User } from './User';

export enum ApiKeyPermission {
  READ_ONLY = 'read-only',
  SYNC = 'sync',
  FULL_ACCESS = 'full-access',
}

@Entity()
export class ApiKey extends BaseEntity {
  @Property()
  name!: string;

  /**
   * The first few characters of the key to display to the user
   */
  @Property()
  prefix!: string;

  /**
   * The hashed key using bcrypt or similar
   * We only store the hash of the key
   */
  @Property()
  keyHash!: string;

  @Enum(() => ApiKeyPermission)
  permission: ApiKeyPermission = ApiKeyPermission.READ_ONLY;

  @Property({ nullable: true })
  lastUsedAt?: Date;

  @Property({ nullable: true })
  expiresAt?: Date;

  @ManyToOne(() => User)
  user!: User;

  @Property({ persist: false })
  plainKey?: string;
}
