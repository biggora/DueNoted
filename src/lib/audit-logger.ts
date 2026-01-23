import { getEM } from './db';
import { logger } from './logger';
import type { UserEntity } from '@/entities/User.entity';
import {
  AuditLogEntity,
  AuditActionType,
  AuditAction,
  AuditStatus,
} from '@/entities/AuditLog.entity';

// Re-export types for convenience
export type { AuditLogEntity } from '@/entities/AuditLog.entity';
export { AuditActionType, AuditAction, AuditStatus } from '@/entities/AuditLog.entity';

/**
 * Audit log entry options
 */
export interface AuditLogOptions {
  actionType: AuditActionType;
  action: AuditAction;
  status?: AuditStatus;
  entityType?: string;
  entityId?: string;
  ipAddress?: string;
  userAgent?: string;
  description: string;
  metadata?: Record<string, unknown>;
  errorMessage?: string;
  sessionId?: string;
}

/**
 * Request context for automatic audit logging
 */
export interface RequestContext {
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
}

/**
 * Extract request context from a Request object
 */
export function extractRequestContext(req: Request): RequestContext {
  return {
    ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
    userAgent: req.headers.get('user-agent') || undefined,
    sessionId: req.headers.get('x-session-id') || undefined,
  };
}

/**
 * Create an audit log entry
 *
 * @param user - The user who performed the action (optional for system actions)
 * @param options - Audit log options
 */
export async function createAuditLog(
  user: UserEntity | null | undefined,
  options: AuditLogOptions
): Promise<void> {
  try {
    const em = await getEM();
    const auditLog = em.create(AuditLogEntity, {
      user: user || undefined,
      userEmail: user?.email,
      userRole: user?.role,
      actionType: options.actionType,
      action: options.action,
      status: options.status ?? AuditStatus.SUCCESS,
      entityType: options.entityType,
      entityId: options.entityId,
      ipAddress: options.ipAddress,
      userAgent: options.userAgent?.slice(0, 500), // Limit length
      description: options.description,
      metadata: options.metadata,
      errorMessage: options.errorMessage?.slice(0, 1000), // Limit length
      sessionId: options.sessionId,
    });

    await em.persist(auditLog).flush();

    logger.info({
      msg: 'Audit log created',
      auditLogId: auditLog.id,
      action: options.action,
      actionType: options.actionType,
      userId: user?.id,
      status: options.status ?? AuditStatus.SUCCESS,
    });
  } catch (error) {
    // Log errors without failing the main operation
    logger.error({
      msg: 'Failed to create audit log',
      error: error instanceof Error ? error.message : String(error),
      action: options.action,
      userId: user?.id,
    });
  }
}

/**
 * Create an audit log entry from a request context
 *
 * @param user - The user who performed the action
 * @param req - The request object
 * @param options - Audit log options (ipAddress, userAgent, sessionId will be extracted from req)
 */
export async function createAuditLogFromRequest(
  user: UserEntity | null | undefined,
  req: Request,
  options: Omit<AuditLogOptions, 'ipAddress' | 'userAgent' | 'sessionId'>
): Promise<void> {
  const context = extractRequestContext(req);
  await createAuditLog(user, {
    ...options,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    sessionId: context.sessionId,
  });
}

/**
 * Create an audit log entry for admin actions
 */
export async function logAdminAction(
  user: UserEntity | null,
  action: AuditAction,
  description: string,
  req?: Request,
  additionalOptions?: Partial<Omit<AuditLogOptions, 'actionType' | 'action' | 'description'>>
): Promise<void> {
  const options: AuditLogOptions = {
    actionType: AuditActionType.ADMIN,
    action,
    description,
    ...additionalOptions,
  };

  if (req) {
    await createAuditLogFromRequest(user, req, options);
  } else {
    await createAuditLog(user, options);
  }
}

/**
 * Create an audit log entry for auth actions
 */
export async function logAuthAction(
  user: UserEntity | null,
  action: AuditAction,
  description: string,
  req?: Request,
  additionalOptions?: Partial<Omit<AuditLogOptions, 'actionType' | 'action' | 'description'>>
): Promise<void> {
  const options: AuditLogOptions = {
    actionType: AuditActionType.AUTH,
    action,
    description,
    ...additionalOptions,
  };

  if (req) {
    await createAuditLogFromRequest(user, req, options);
  } else {
    await createAuditLog(user, options);
  }
}

/**
 * Create an audit log entry for security actions
 */
export async function logSecurityEvent(
  user: UserEntity | null,
  action: AuditAction,
  description: string,
  req?: Request,
  additionalOptions?: Partial<Omit<AuditLogOptions, 'actionType' | 'action' | 'description'>>
): Promise<void> {
  const options: AuditLogOptions = {
    actionType: AuditActionType.SECURITY,
    action,
    description,
    ...additionalOptions,
  };

  if (req) {
    await createAuditLogFromRequest(user, req, options);
  } else {
    await createAuditLog(user, options);
  }
}

/**
 * Create an audit log entry for data actions
 */
export async function logDataAction(
  user: UserEntity | null,
  action: AuditAction,
  description: string,
  entityType?: string,
  entityId?: string,
  req?: Request,
  additionalOptions?: Partial<Omit<AuditLogOptions, 'actionType' | 'action' | 'description'>>
): Promise<void> {
  const options: AuditLogOptions = {
    actionType: AuditActionType.DATA,
    action,
    description,
    entityType,
    entityId,
    ...additionalOptions,
  };

  if (req) {
    await createAuditLogFromRequest(user, req, options);
  } else {
    await createAuditLog(user, options);
  }
}

/**
 * Query audit logs with filtering options
 */
export async function queryAuditLogs(filters: {
  userId?: string;
  actionType?: AuditActionType;
  action?: AuditAction;
  entityType?: string;
  entityId?: string;
  status?: AuditStatus;
  limit?: number;
  offset?: number;
  startDate?: Date;
  endDate?: Date;
}): Promise<{ logs: AuditLogEntity[]; total: number }> {
  const em = await getEM();
  const { limit = 50, offset = 0, ...restFilters } = filters;

  const where: Record<string, unknown> = {};

  if (restFilters.userId) {
    where.userId = restFilters.userId;
  }
  if (restFilters.actionType) {
    where.actionType = restFilters.actionType;
  }
  if (restFilters.action) {
    where.action = restFilters.action;
  }
  if (restFilters.entityType) {
    where.entityType = restFilters.entityType;
  }
  if (restFilters.entityId) {
    where.entityId = restFilters.entityId;
  }
  if (restFilters.status) {
    where.status = restFilters.status;
  }

  const [logs, total] = await em.findAndCount(
    AuditLogEntity,
    {
      ...where,
      ...(restFilters.startDate || restFilters.endDate
        ? {
            createdAt: {
              ...(restFilters.startDate && { $gte: restFilters.startDate }),
              ...(restFilters.endDate && { $lte: restFilters.endDate }),
            },
          }
        : {}),
    },
    {
      orderBy: { createdAt: 'DESC' },
      limit,
      offset,
    }
  );

  return { logs, total };
}
