import { Entity, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';
import type { Reminder } from './Reminder';

export const NotificationType = {
  INFO: 'info',
  WARNING: 'warning',
  DANGER: 'danger',
} as const;

export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

@Entity()
export class Notification extends BaseEntity {
  @ManyToOne('User')
  user!: User;

  @ManyToOne('Reminder', { nullable: true })
  reminder?: Reminder;

  @Property({ type: 'string' })
  title!: string;

  @Property({ type: 'string' })
  message!: string;

  @Enum(() => NotificationType)
  type: NotificationType = NotificationType.INFO;

  @Property({ type: 'boolean' })
  isRead: boolean = false;
}
