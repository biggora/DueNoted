/**
 * Entity name constants for type-safe references
 */

// Entity name constants
export const ENTITY_NAMES = {
  User: 'UserEntity',
  Subscription: 'SubscriptionEntity',
  Document: 'DocumentEntity',
  Category: 'CategoryEntity',
  Reminder: 'ReminderEntity',
  Notification: 'NotificationEntity',
  RefreshToken: 'RefreshTokenEntity',
  PasswordResetToken: 'PasswordResetTokenEntity',
  AuditLog: 'AuditLogEntity',
  ApiKey: 'ApiKeyEntity',
  AuthProvider: 'AuthProviderEntity',
  UserIdentity: 'UserIdentityEntity',
  DocumentType: 'DocumentTypeEntity',
  Setting: 'SettingEntity',
} as const;

// Entity name type union
export type EntityName = (typeof ENTITY_NAMES)[keyof typeof ENTITY_NAMES];
