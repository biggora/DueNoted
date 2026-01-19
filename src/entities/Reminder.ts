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

export enum ReminderLeadTimeEnum {
  ONE_DAY = '1d',
  TWO_DAYS = '2d',
  THREE_DAYS = '3d',
  FOUR_DAYS = '4d',
  FIVE_DAYS = '5d',
  SIX_DAYS = '6d',
  SEVEN_DAYS = '7d',
  EIGHT_DAYS = '8d',
  NINE_DAYS = '9d',
  TEN_DAYS = '10d',
  ONE_WEEK = '1w',
  TWO_WEEKS = '2w',
  THREE_WEEKS = '3w',
  ONE_MONTH = '1m',
  TWO_MONTHS = '2m',
  THREE_MONTHS = '3m',
  FOUR_MONTHS = '4m',
  FIVE_MONTHS = '5m',
  SIX_MONTHS = '6m',
}

export enum ReminderRepeatEnum {
  NONE = 'none',
  ONCE_DAILY = 'once_daily',
  TWICE_DAILY = 'twice_daily',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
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

  @Enum({ items: () => ReminderLeadTimeEnum, nullable: true })
  leadTime?: ReminderLeadTimeEnum;

  @Enum({ items: () => ReminderRepeatEnum, nullable: true })
  repeat?: ReminderRepeatEnum;
}
