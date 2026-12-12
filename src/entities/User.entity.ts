import { EntitySchema, Collection } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import { CategoryEntity } from './Category.entity';
import { SubscriptionEntity } from './Subscription.entity';
import { DocumentEntity } from './Document.entity';
import { ReminderEntity } from './Reminder.entity';
import { NotificationEntity } from './Notification.entity';
import { ApiKeyEntity } from './ApiKey.entity';
import { UserIdentityEntity } from './UserIdentity.entity';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/lib/constants';
import { UserThemes, type WebhookFormat } from '@/config';

/**
 * User role enumeration
 */
export const UserRole = {
  USER: 'user',
  ADMIN: 'admin',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const NotificationWebhookEvents = ['reminder', 'subscription', 'document'] as const;

export type NotificationWebhookEvent = (typeof NotificationWebhookEvents)[number];

export interface UserNotificationWebhookConfig {
  enabled: boolean;
  url: string;
  secret?: string;
  events: NotificationWebhookEvent[];
}

/** One outgoing webhook of a user (a user can have several). */
export interface UserWebhookTarget {
  id: string;
  name: string;
  enabled: boolean;
  url: string;
  secret?: string;
  format: WebhookFormat;
  events: NotificationWebhookEvent[];
}

/**
 * User entity representing application users
 */
export class UserEntity extends BaseEntity {
  /** Unique email address for authentication */
  email!: string;

  /** Hashed password using bcrypt */
  passwordHash!: string;

  /** User's display name */
  name!: string;

  /** User role determining access permissions */
  role: UserRole = UserRole.USER;

  /** User's preferred locale for localization (e.g., 'en-US', 'fr-FR') */
  locale: string = DEFAULT_LOCALE;

  /** User's theme preference (light, dark, or system) */
  theme: string = UserThemes.SYSTEM;

  /** Default currency for displaying amounts (e.g., 'USD', 'EUR') */
  currency: string = DEFAULT_CURRENCY;

  /**
   * Default days before expiry to send reminders
   * @example [30, 7, 1] means send reminders 30, 7, and 1 day before
   */
  defaultReminderDays?: number[];

  /**
   * Default reminder settings for subscriptions
   */
  defaultSubscriptionReminder?: {
    leadTime: number;
    repeat: string;
  };

  /**
   * Default reminder settings for documents
   */
  defaultDocumentReminder?: {
    leadTime: string;
    repeat: string;
  };

  /** User-specific webhook configuration for notifications */
  notificationWebhook?: UserNotificationWebhookConfig | null;

  /** User webhook targets; supersedes the legacy single `notificationWebhook` once saved */
  notificationWebhooks?: UserWebhookTarget[] | null;

  /** User's categories */
  categories = new Collection<CategoryEntity>(this);

  /** User's subscriptions */
  subscriptions = new Collection<SubscriptionEntity>(this);

  /** User's documents */
  documents = new Collection<DocumentEntity>(this);

  /** User's reminders */
  reminders = new Collection<ReminderEntity>(this);

  /** User's notifications */
  notifications = new Collection<NotificationEntity>(this);

  /** User's API keys */
  apiKeys = new Collection<ApiKeyEntity>(this);

  /** User's OAuth identities */
  identities = new Collection<UserIdentityEntity>(this);

  /** Google OAuth ID (Deprecated: Use identities) */
  googleId?: string;

  /** GitHub OAuth ID (Deprecated: Use identities) */
  githubId?: string;

  /** User's avatar URL from OAuth provider */
  avatarUrl?: string;
}

export const UserSchema = new EntitySchema<UserEntity>({
  class: UserEntity,
  tableName: 'user',
  properties: {
    ...BaseProperties,
    email: { type: 'string', unique: true },
    passwordHash: { type: 'string' },
    name: { type: 'string' },
    role: { enum: true, items: () => UserRole, default: UserRole.USER },
    locale: { type: 'string', default: DEFAULT_LOCALE },
    theme: { type: 'string', default: UserThemes.SYSTEM },
    currency: { type: 'string', default: DEFAULT_CURRENCY },
    defaultReminderDays: { type: 'json', nullable: true },
    defaultSubscriptionReminder: { type: 'json', nullable: true },
    defaultDocumentReminder: { type: 'json', nullable: true },
    notificationWebhook: { type: 'json', nullable: true },
    notificationWebhooks: { type: 'json', nullable: true },
    categories: { kind: '1:m', entity: () => CategoryEntity, mappedBy: 'user' },
    subscriptions: { kind: '1:m', entity: () => SubscriptionEntity, mappedBy: 'user' },
    documents: { kind: '1:m', entity: () => DocumentEntity, mappedBy: 'user' },
    reminders: { kind: '1:m', entity: () => ReminderEntity, mappedBy: 'user' },
    notifications: { kind: '1:m', entity: () => NotificationEntity, mappedBy: 'user' },
    apiKeys: { kind: '1:m', entity: () => ApiKeyEntity, mappedBy: 'user' },
    identities: { kind: '1:m', entity: () => UserIdentityEntity, mappedBy: 'user' },
    googleId: { type: 'string', nullable: true, unique: true },
    githubId: { type: 'string', nullable: true, unique: true },
    avatarUrl: { type: 'string', nullable: true },
  },
});
