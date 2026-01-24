import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import { UserEntity } from './User.entity';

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
export class AuditLogEntity extends BaseEntity {
  /** User who performed the action (null for system actions) */
  user?: UserEntity;

  /** Email of the user at time of action (for historical accuracy) */
  userEmail?: string;

  /** Role of the user at time of action */
  userRole?: string;

  /** Type of action (admin, auth, security, data) */
  actionType!: AuditActionType;

  /** Specific action performed */
  action!: AuditAction;

  /** Status of the action (success, failure, partial) */
  status: AuditStatus = AuditStatus.SUCCESS;

  /** Type of entity affected (User, Subscription, Document, etc.) */
  entityType?: string;

  /** ID of the entity affected */
  entityId?: string;

  /** IP address of the request */
  ipAddress?: string;

  /** User agent string of the request */
  userAgent?: string;

  /** Description of the action */
  description!: string;

  /** Additional metadata (JSON) */
  metadata?: Record<string, unknown>;

  /** Error message if the action failed */
  errorMessage?: string;

  /** Session ID associated with the action */
  sessionId?: string;
}

export const AuditLogSchema = new EntitySchema<AuditLogEntity>({
  class: AuditLogEntity,
  tableName: 'audit_log',
  name: 'AuditLogEntity',
  extends: 'BaseEntity',
  indexes: [
    { properties: ['user', 'actionType', 'action'] },
    { properties: ['actionType', 'action'] },
    { properties: ['createdAt'] },
  ],
  properties: {
    ...BaseProperties,
    user: { kind: 'm:1', entity: 'UserEntity', nullable: true },
    userEmail: { type: 'string', nullable: true },
    userRole: { type: 'string', nullable: true },
    actionType: { enum: true, items: () => AuditActionType },
    action: { enum: true, items: () => AuditAction },
    status: { enum: true, items: () => AuditStatus, default: AuditStatus.SUCCESS },
    entityType: { type: 'string', nullable: true },
    entityId: { type: 'string', nullable: true },
    ipAddress: { type: 'string', nullable: true },
    userAgent: { type: 'string', nullable: true, length: 500 },
    description: { type: 'string', length: 500 },
    metadata: { type: 'json', nullable: true },
    errorMessage: { type: 'string', nullable: true, length: 1000 },
    sessionId: { type: 'string', nullable: true },
  },
});
