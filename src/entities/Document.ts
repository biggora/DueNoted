import { Entity, Property, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';
import { type DocumentType } from '@/config';

@Entity()
export class Document extends BaseEntity {
  @ManyToOne('User')
  user!: User;

  @Property()
  name!: string;

  @Property()
  type!: DocumentType;

  @Property({ nullable: true })
  customType?: string;

  @Property({ nullable: true })
  documentNumber?: string;

  @Property({ nullable: true })
  issueDate?: Date;

  @Property()
  expiryDate!: Date;

  @Property({ nullable: true })
  issuingAuthority?: string;

  @Property({ nullable: true })
  url?: string;

  @Property({ nullable: true })
  notes?: string;
}
