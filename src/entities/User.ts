import { Entity, Property, Enum, OneToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { Category } from './Category';
import type { Subscription } from './Subscription';
import type { Document } from './Document';
import type { Reminder } from './Reminder';
import type { Notification } from './Notification';
import type { ApiKey } from './ApiKey';
import type { UserIdentity } from './UserIdentity';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/lib/constants';
import { UserThemes } from '@/config';

/**
 * User role enumeration
 */
export const UserRole = {
  USER: 'user',
  ADMIN: 'admin',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

/**
 * User entity representing application users
 */
@Entity()
export class User extends BaseEntity {
  /** Unique email address for authentication */
  @Property({ type: 'string', unique: true })
  email!: string;

  /** Hashed password using bcrypt */
  @Property({ type: 'string' })
  passwordHash!: string;

  /** User's display name */
  @Property({ type: 'string' })
  name!: string;

  /** User role determining access permissions */
  @Enum(() => UserRole)
  role: UserRole = UserRole.USER;

  /** User's preferred locale for localization (e.g., 'en-US', 'fr-FR') */
  @Property({ type: 'string', default: DEFAULT_LOCALE })
  locale: string = DEFAULT_LOCALE;

  /** User's theme preference (light, dark, or system) */
  @Property({ type: 'string', default: UserThemes.SYSTEM })
  theme: string = UserThemes.SYSTEM;

  /** Default currency for displaying amounts (e.g., 'USD', 'EUR') */
  @Property({ type: 'string', default: DEFAULT_CURRENCY })
  currency: string = DEFAULT_CURRENCY;

  /**
   * Default days before expiry to send reminders
   * @example [30, 7, 1] means send reminders 30, 7, and 1 day before
   */
  @Property({ type: 'json', nullable: true })
  defaultReminderDays?: number[];

  /**
   * Default reminder settings for subscriptions
   */
  @Property({ type: 'json', nullable: true })
  defaultSubscriptionReminder?: {
    leadTime: number;
    repeat: string;
  };

  /**
   * Default reminder settings for documents
   */
  @Property({ type: 'json', nullable: true })
  defaultDocumentReminder?: {
    leadTime: string;
    repeat: string;
  };

  /** User's categories */
  @OneToMany('Category', 'user')
  categories = new Collection<Category>(this);

  /** User's subscriptions */
  @OneToMany('Subscription', 'user')
  subscriptions = new Collection<Subscription>(this);

  /** User's documents */
  @OneToMany('Document', 'user')
  documents = new Collection<Document>(this);

  /** User's reminders */
  @OneToMany('Reminder', 'user')
  reminders = new Collection<Reminder>(this);

  /** User's notifications */
  @OneToMany('Notification', 'user')
  notifications = new Collection<Notification>(this);

  /** User's API keys */
  @OneToMany('ApiKey', 'user')
  apiKeys = new Collection<ApiKey>(this);

  /** User's OAuth identities */
  @OneToMany('UserIdentity', 'user')
  identities = new Collection<UserIdentity>(this);

  /** Google OAuth ID (Deprecated: Use identities) */
  @Property({ type: 'string', nullable: true, unique: true })
  googleId?: string;

  /** GitHub OAuth ID (Deprecated: Use identities) */
  @Property({ type: 'string', nullable: true, unique: true })
  githubId?: string;

  /** User's avatar URL from OAuth provider */
  @Property({ type: 'string', nullable: true })
  avatarUrl?: string;
}
