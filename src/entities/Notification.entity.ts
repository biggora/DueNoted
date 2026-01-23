import { EntitySchema } from '@mikro-orm/core';
import { BaseEntityEntity, BaseProperties } from './BaseEntity.entity';
import type { UserEntity } from './User.entity';
import type { ReminderEntity } from './Reminder.entity';

export const NotificationType = {
  INFO: 'info',
  WARNING: 'warning',
  DANGER: 'danger',
} as const;

export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export class NotificationEntity extends BaseEntityEntity {
  user!: UserEntity;
  reminder?: ReminderEntity;
  title!: string;
  message!: string;
  type: NotificationType = NotificationType.INFO;
  isRead: boolean = false;
}

export const NotificationSchema = new EntitySchema<NotificationEntity>({
  class: NotificationEntity,
  name: 'Notification',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    user: { kind: 'm:1', entity: 'User' },
    reminder: { kind: 'm:1', entity: 'Reminder', nullable: true },
    title: { type: 'string' },
    message: { type: 'string' },
    type: { enum: true, items: () => NotificationType, default: NotificationType.INFO },
    isRead: { type: 'boolean', default: false },
  },
});
