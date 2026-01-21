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
  @Property({ type: 'boolean' })
  isActive: boolean = true;

  @ManyToOne('User')
  user!: User;

  @Property({ type: 'string' })
  name!: string;

  @Property({ type: 'string' })
  type!: DocumentType;

  @Property({ type: 'string', nullable: true })
  customType?: string;

  @Property({ type: 'string', nullable: true })
  documentNumber?: string;

  @Property({ type: 'datetime', nullable: true })
  issueDate?: Date;

  @Property({ type: 'datetime' })
  expiryDate!: Date;

  @Property({ type: 'string', nullable: true })
  issuingAuthority?: string;

  @Property({ type: 'string', nullable: true })
  url?: string;

  @Property({ type: 'string', nullable: true })
  notes?: string;

  /** Reminder lead time (1-3 weeks, 1-6 months) - null means no reminder */
  @Property({ type: 'string', nullable: true })
  reminderLeadTime?: DocumentReminderLeadTime;

  /** Reminder repeat frequency (none, daily, weekly, monthly) */
  @Property({ type: 'string', nullable: true })
  reminderRepeat?: DocumentReminderRepeat;

  /** When the last reminder was successfully sent for the current expiry cycle */
  @Property({ type: 'datetime', nullable: true })
  lastReminderSentAt?: Date;
}
