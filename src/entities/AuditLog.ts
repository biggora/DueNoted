import { Entity, Property, Enum, Index, ManyToOne, OptionalProps } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import { User } from './User';

/**
 * Audit action types for categorization
 */
export const AuditActionType = {
  ADMIN: 'admin',
  AUTH: 'auth',
  SECURITY: 'security',
  DATA: 'data',
} as const;

export type AuditActionType = (typeof AuditActionType)[keyof typeof AuditActionType];

/**
 * Specific actions within each type
 */
export const AuditAction = {
  // Admin actions
  USER_CREATED: 'user_created',
  USER_UPDATED: 'user_updated',
  USER_DELETED: 'user_deleted',
  SETTINGS_UPDATED: 'settings_updated',
  CATEGORY_CREATED: 'category_created',
  CATEGORY_UPDATED: 'category_updated',
  CATEGORY_DELETED: 'category_deleted',

  // Auth actions
  LOGIN: 'login',
  LOGOUT: 'logout',
  REGISTER: 'register',
  PASSWORD_CHANGE: 'password_change',
  PASSWORD_RESET_REQUEST: 'password_reset_request',
  PASSWORD_RESET_COMPLETE: 'password_reset_complete',

  // Security actions
  LOGIN_FAILED: 'login_failed',
  UNAUTHORIZED_ACCESS: 'unauthorized_access',
  RATE_LIMIT_EXCEEDED: 'rate_limit_exceeded',
  TOKEN_REFRESHED: 'token_refreshed',
  TOKEN_INVALIDATED: 'token_invalidated',

  // Data actions
  SUBSCRIPTION_CREATED: 'subscription_created',
  SUBSCRIPTION_UPDATED: 'subscription_updated',
  SUBSCRIPTION_DELETED: 'subscription_deleted',
  DOCUMENT_CREATED: 'document_created',
  DOCUMENT_UPDATED: 'document_updated',
  DOCUMENT_DELETED: 'document_deleted',
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

/**
 * Audit log status
 */
export const AuditStatus = {
  SUCCESS: 'success',
  FAILURE: 'failure',
  PARTIAL: 'partial',
} as const;

export type AuditStatus = (typeof AuditStatus)[keyof typeof AuditStatus];

/**
 * Audit log entity for tracking admin and security-sensitive actions
 */
@Entity()
@Index({ properties: ['user', 'actionType', 'action'] })
@Index({ properties: ['actionType', 'action'] })
@Index({ properties: ['createdAt'] })
export class AuditLog extends BaseEntity {
  // Properties with default values in BaseEntity are optional when creating entities
  [OptionalProps]?: 'id' | 'createdAt' | 'updatedAt';
  /** User who performed the action (null for system actions) */
  @ManyToOne(() => User, { nullable: true })
  user?: User;

  /** Email of the user at time of action (for historical accuracy) */
  @Property({ type: 'string', nullable: true })
  userEmail?: string;

  /** Role of the user at time of action */
  @Property({ type: 'string', nullable: true })
  userRole?: string;

  /** Type of action (admin, auth, security, data) */
  @Enum(() => AuditActionType)
  actionType!: AuditActionType;

  /** Specific action performed */
  @Enum(() => AuditAction)
  action!: AuditAction;

  /** Status of the action (success, failure, partial) */
  @Enum(() => AuditStatus)
  status: AuditStatus = AuditStatus.SUCCESS;

  /** Type of entity affected (User, Subscription, Document, etc.) */
  @Property({ type: 'string', nullable: true })
  entityType?: string;

  /** ID of the entity affected */
  @Property({ type: 'string', nullable: true })
  entityId?: string;

  /** IP address of the request */
  @Property({ type: 'string', nullable: true })
  ipAddress?: string;

  /** User agent string of the request */
  @Property({ type: 'string', nullable: true, length: 500 })
  userAgent?: string;

  /** Description of the action */
  @Property({ type: 'string', length: 500 })
  description!: string;

  /** Additional metadata (JSON) */
  @Property({ type: 'json', nullable: true })
  metadata?: Record<string, unknown>;

  /** Error message if the action failed */
  @Property({ type: 'string', nullable: true, length: 1000 })
  errorMessage?: string;

  /** Session ID associated with the action */
  @Property({ type: 'string', nullable: true })
  sessionId?: string;
}
