import { Entity, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';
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

@Entity()
export class Reminder extends BaseEntity {
  @Property({ type: 'boolean' })
  isActive: boolean = true;

  @ManyToOne('User')
  user!: User;

  @Property({ type: 'string' })
  title!: string;

  @Property({ columnType: 'text', type: 'text', nullable: true })
  description?: string;

  @Property({ type: 'datetime' })
  dueDate!: Date;

  @Enum(() => ReminderPriority)
  priority: ReminderPriority = ReminderPriority.MEDIUM;

  @Property({ type: 'boolean' })
  isCompleted: boolean = false;

  @Property({ type: 'string', nullable: true })
  entityType?: 'subscription' | 'document' | 'manual';

  @Property({ type: 'string', nullable: true })
  entityId?: string;

  @Property({ type: 'datetime', nullable: true })
  lastReminderSentAt?: Date;

  @Enum(() => NotifyVia)
  notifyVia: NotifyVia = NotifyVia.APP;

  @Property({ type: 'string', nullable: true })
  webhookUrl?: string;

  @Property({ type: 'number', nullable: true })
  reminderLeadTime?: number;

  @Enum({ items: () => ReminderRepeats, nullable: true })
  reminderRepeat?: ReminderRepeat;
}
