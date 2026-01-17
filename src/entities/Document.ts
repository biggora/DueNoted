import { Entity, Property, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';

@Entity()
export class Document extends BaseEntity {
  @ManyToOne('User')
  user!: User;

  @Property()
  name!: string;

  @Property()
  type!: 'passport' | 'visa' | 'driver_license' | 'insurance' | 'certificate' | 'custom';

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
  notes?: string;
}
