import { Entity, Property, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';
import {
  type DocumentType,
  type DocumentReminderLeadTime,
  type DocumentReminderRepeat,
} from '@/config';

@Entity()
export class Document extends BaseEntity {
  /** Whether the document is currently active/valid */
  @Property()
  isActive: boolean = true;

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

  /** Reminder lead time (1-3 weeks, 1-6 months) - null means no reminder */
  @Property({ nullable: true })
  reminderLeadTime?: DocumentReminderLeadTime;

  /** Reminder repeat frequency (none, daily, weekly, monthly) */
  @Property({ nullable: true })
  reminderRepeat?: DocumentReminderRepeat;

  /** When the last reminder was successfully sent for the current expiry cycle */
  @Property({ nullable: true })
  lastReminderSentAt?: Date;
}
