import { Entity, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';

export enum ReminderPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export enum NotifyVia {
  APP = 'app',
  EMAIL = 'email',
  WEBHOOK = 'webhook',
}

@Entity()
export class Reminder extends BaseEntity {
  @ManyToOne('User')
  user!: User;

  @Property()
  title!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property()
  dueDate!: Date;

  @Enum(() => ReminderPriority)
  priority: ReminderPriority = ReminderPriority.MEDIUM;

  @Property()
  isCompleted: boolean = false;

  @Property({ nullable: true })
  entityType?: 'subscription' | 'document' | 'manual';

  @Property({ nullable: true })
  entityId?: string;

  @Property({ nullable: true })
  lastSentAt?: Date;

  @Enum(() => NotifyVia)
  notifyVia: NotifyVia = NotifyVia.APP;

  @Property()
  isEnabled: boolean = true;

  @Property({ nullable: true })
  webhookUrl?: string;

  @Property({ nullable: true })
  daysBefore?: number;
}
