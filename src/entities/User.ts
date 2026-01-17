import { Entity, Property, Enum, OneToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { Category } from './Category';
import type { Subscription } from './Subscription';
import type { Document } from './Document';
import type { Reminder } from './Reminder';
import type { Notification } from './Notification';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/lib/constants';
import { UserThemes } from '@/config';

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

@Entity()
export class User extends BaseEntity {
  @Property({ unique: true })
  email!: string;

  @Property()
  passwordHash!: string;

  @Property()
  name!: string;

  @Enum(() => UserRole)
  role: UserRole = UserRole.USER;

  @Property({ default: DEFAULT_LOCALE })
  locale: string = DEFAULT_LOCALE;

  @Property({ default: UserThemes.SYSTEM })
  theme: string = UserThemes.SYSTEM;

  @Property({ default: DEFAULT_CURRENCY })
  currency: string = DEFAULT_CURRENCY;

  @Property({ type: 'json', nullable: true })
  defaultReminderDays?: number[]; // e.g., [30, 7, 1] means 30, 7, and 1 day before

  @OneToMany('Category', 'user')
  categories = new Collection<Category>(this);

  @OneToMany('Subscription', 'user')
  subscriptions = new Collection<Subscription>(this);

  @OneToMany('Document', 'user')
  documents = new Collection<Document>(this);

  @OneToMany('Reminder', 'user')
  reminders = new Collection<Reminder>(this);

  @OneToMany('Notification', 'user')
  notifications = new Collection<Notification>(this);
}
