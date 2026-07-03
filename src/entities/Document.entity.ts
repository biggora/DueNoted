import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import { UserEntity } from './User.entity';
import {
  type DocumentType,
  type DocumentReminderLeadTime,
  type DocumentReminderRepeat,
} from '@/config';

export class DocumentEntity extends BaseEntity {
  /** Whether the document is currently active/valid */
  isActive: boolean = true;

  user!: UserEntity;

  name!: string;

  type!: DocumentType;

  customType?: string;

  documentNumber?: string;

  issueDate?: Date;

  expiryDate!: Date;

  issuingAuthority?: string;

  url?: string;

  notes?: string;

  /** Reminder lead time (1-3 weeks, 1-6 months) - null means no reminder */
  reminderLeadTime?: DocumentReminderLeadTime;

  /** Reminder repeat frequency (none, daily, weekly, monthly) */
  reminderRepeat?: DocumentReminderRepeat;

  /** When the last reminder was successfully sent for the current expiry cycle */
  lastReminderSentAt?: Date;
}

export const DocumentSchema = new EntitySchema<DocumentEntity>({
  class: DocumentEntity,
  tableName: 'document',
  indexes: [{ properties: ['user', 'expiryDate'] }],
  properties: {
    ...BaseProperties,
    isActive: { type: 'boolean', default: true },
    user: { kind: 'm:1', entity: () => UserEntity },
    name: { type: 'string' },
    type: { type: 'string' },
    customType: { type: 'string', nullable: true },
    documentNumber: { type: 'string', nullable: true },
    issueDate: { type: 'datetime', nullable: true },
    expiryDate: { type: 'datetime' },
    issuingAuthority: { type: 'string', nullable: true },
    url: { type: 'string', nullable: true },
    notes: { type: 'string', nullable: true },
    reminderLeadTime: { type: 'string', nullable: true },
    reminderRepeat: { type: 'string', nullable: true },
    lastReminderSentAt: { type: 'datetime', nullable: true },
  },
});
