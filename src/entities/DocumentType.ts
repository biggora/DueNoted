import { Entity, Property, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';

@Entity()
export class DocumentType extends BaseEntity {
  @Property({ type: 'string' })
  name!: string;

  @ManyToOne('User', { nullable: true })
  user?: User;

  @Property({ type: 'boolean' })
  isSystem: boolean = false;
}
