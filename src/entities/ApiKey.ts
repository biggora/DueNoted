import { Entity, Property, Enum, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import { User } from './User';

export const ApiKeyPermission = {
  READ_ONLY: 'read-only',
  SYNC: 'sync',
  FULL_ACCESS: 'full-access',
} as const;

export type ApiKeyPermission = (typeof ApiKeyPermission)[keyof typeof ApiKeyPermission];

@Entity()
export class ApiKey extends BaseEntity {
  @Property({ type: 'string' })
  name!: string;

  /**
   * The first few characters of the key to display to the user
   */
  @Property({ type: 'string' })
  prefix!: string;

  /**
   * The hashed key using bcrypt or similar
   * We only store the hash of the key
   */
  @Property({ type: 'string' })
  keyHash!: string;

  @Enum(() => ApiKeyPermission)
  permission: ApiKeyPermission = ApiKeyPermission.READ_ONLY;

  @Property({ type: 'datetime', nullable: true })
  lastUsedAt?: Date;

  @Property({ type: 'datetime', nullable: true })
  expiresAt?: Date;

  @ManyToOne(() => User)
  user!: User;

  @Property({ persist: false, type: 'string' })
  plainKey?: string;
}
