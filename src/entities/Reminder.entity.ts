import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import type { UserEntity } from './User.entity';
import { type ReminderRepeat, ReminderRepeats } from '@/config';

export const ReminderPriority = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
} as const;

export type ReminderPriority = (typeof ReminderPriority)[keyof typeof ReminderPriority];

export const NotifyVia = {
  APP: 'app',
  EMAIL: 'email',
  WEBHOOK: 'webhook',
} as const;

export type NotifyVia = (typeof NotifyVia)[keyof typeof NotifyVia];

export class ReminderEntity extends BaseEntity {
  isActive: boolean = true;
  user!: UserEntity;
  title!: string;
  description?: string;
  dueDate!: Date;
  priority: ReminderPriority = ReminderPriority.MEDIUM;
  isCompleted: boolean = false;
  entityType?: 'subscription' | 'document' | 'manual';
  entityId?: string;
  lastReminderSentAt?: Date;
  notifyVia: NotifyVia = NotifyVia.APP;
  webhookUrl?: string;
  reminderLeadTime?: number;
  reminderRepeat?: ReminderRepeat;
}

export const ReminderSchema = new EntitySchema<ReminderEntity>({
  class: ReminderEntity,
  tableName: 'reminder',
  name: 'ReminderEntity',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    isActive: { type: 'boolean', default: true },
    user: { kind: 'm:1', entity: 'UserEntity' },
    title: { type: 'string' },
    description: { type: 'text', nullable: true },
    dueDate: { type: 'datetime' },
    priority: { enum: true, items: () => ReminderPriority, default: ReminderPriority.MEDIUM },
    isCompleted: { type: 'boolean', default: false },
    entityType: { type: 'string', nullable: true },
    entityId: { type: 'string', nullable: true },
    lastReminderSentAt: { type: 'datetime', nullable: true },
    notifyVia: { enum: true, items: () => NotifyVia, default: NotifyVia.APP },
    webhookUrl: { type: 'string', nullable: true },
    reminderLeadTime: { type: 'number', nullable: true },
    reminderRepeat: { enum: true, items: () => ReminderRepeats, nullable: true },
  },
});
