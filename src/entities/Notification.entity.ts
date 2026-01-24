import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import type { UserEntity } from './User.entity';
import type { ReminderEntity } from './Reminder.entity';

export const NotificationType = {
  INFO: 'info',
  WARNING: 'warning',
  DANGER: 'danger',
} as const;

export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export class NotificationEntity extends BaseEntity {
  user!: UserEntity;
  reminder?: ReminderEntity;
  title!: string;
  message!: string;
  type: NotificationType = NotificationType.INFO;
  isRead: boolean = false;
}

export const NotificationSchema = new EntitySchema<NotificationEntity>({
  class: NotificationEntity,
  tableName: 'notification',
  name: 'NotificationEntity',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    user: { kind: 'm:1', entity: 'UserEntity' },
    reminder: { kind: 'm:1', entity: 'ReminderEntity', nullable: true },
    title: { type: 'string' },
    message: { type: 'string' },
    type: { enum: true, items: () => NotificationType, default: NotificationType.INFO },
    isRead: { type: 'boolean', default: false },
  },
});
