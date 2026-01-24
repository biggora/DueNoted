import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { faker } from '@faker-js/faker';
import {
  createAuditLog,
  createAuditLogFromRequest,
  extractRequestContext,
  logAdminAction,
  logAuthAction,
  logSecurityEvent,
  logDataAction,
  queryAuditLogs,
} from './audit-logger';
import { getEM } from './db';
import { logger } from './logger';
import type { UserEntity } from '@/entities/User.entity';
import {
  AuditActionType,
  AuditAction,
  AuditStatus,
  AuditLogEntity,
} from '@/entities/AuditLog.entity';

// Mock dependencies
vi.mock('./db', () => ({
  getEM: vi.fn(),
}));

vi.mock('./logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}));

describe('audit-logger', () => {
  let mockEm: {
    create: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    findAndCount: ReturnType<typeof vi.fn>;
    [key: string]: unknown;
  };
  let mockUser: UserEntity;
  let mockRequest: Request;

  beforeEach(() => {
    // Mock user
    mockUser = {
      id: faker.string.uuid(),
      email: faker.internet.email(),
      role: 'USER',
    } as unknown as UserEntity;

    // Mock request
    mockRequest = {
      headers: {
        get: vi.fn((name: string) => {
          const headers: Record<string, string> = {
            'x-forwarded-for': '192.168.1.100',
            'x-real-ip': '10.0.0.1',
            'user-agent': 'TestAgent/1.0',
            'x-session-id': 'session-123',
          };
          return headers[name] || null;
        }),
      },
    } as unknown as Request;

    // Mock EntityManager
    mockEm = {
      create: vi.fn(),
      persist: vi.fn(),
      findAndCount: vi.fn(),
    };

    vi.mocked(getEM).mockResolvedValue(mockEm as never);

    // Setup chain for persist().flush()
    const mockPersistResult = {
      flush: vi.fn().mockResolvedValue(undefined),
    };
    mockEm.persist.mockReturnValue(mockPersistResult);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('extractRequestContext', () => {
    it('should extract context from request with all headers', () => {
      const context = extractRequestContext(mockRequest);

      expect(context).toEqual({
        ipAddress: '192.168.1.100',
        userAgent: 'TestAgent/1.0',
        sessionId: 'session-123',
      });
    });

    it('should handle missing x-forwarded-for header', () => {
      vi.mocked(mockRequest.headers.get).mockImplementation((name: string) => {
        if (name === 'x-forwarded-for') return null;
        if (name === 'x-real-ip') return '10.0.0.1';
        if (name === 'user-agent') return 'TestAgent/1.0';
        return null;
      });

      const context = extractRequestContext(mockRequest);

      expect(context.ipAddress).toBe('10.0.0.1');
    });

    it('should handle all missing headers', () => {
      vi.mocked(mockRequest.headers.get).mockReturnValue(null);

      const context = extractRequestContext(mockRequest);

      expect(context).toEqual({
        ipAddress: undefined,
        userAgent: undefined,
        sessionId: undefined,
      });
    });
  });

  describe('createAuditLog', () => {
    it('should create audit log successfully', async () => {
      const mockAuditLog = {
        id: faker.string.uuid(),
        createdAt: new Date(),
      };

      mockEm.create.mockReturnValue(mockAuditLog);

      const options = {
        actionType: AuditActionType.DATA,
        action: AuditAction.SUBSCRIPTION_CREATED,
        description: 'Test action',
        entityType: 'Subscription',
        entityId: faker.string.uuid(),
      };

      await createAuditLog(mockUser, options);

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          user: mockUser,
          userEmail: mockUser.email,
          userRole: mockUser.role,
          actionType: AuditActionType.DATA,
          action: AuditAction.SUBSCRIPTION_CREATED,
          status: AuditStatus.SUCCESS,
          entityType: 'Subscription',
          entityId: options.entityId,
          description: 'Test action',
        })
      );

      expect(mockEm.persist).toHaveBeenCalledWith(mockAuditLog);

      expect(logger.info).toHaveBeenCalledWith({
        msg: 'Audit log created',
        auditLogId: mockAuditLog.id,
        action: AuditAction.SUBSCRIPTION_CREATED,
        actionType: AuditActionType.DATA,
        userId: mockUser.id,
        status: AuditStatus.SUCCESS,
      });
    });

    it('should handle database errors gracefully', async () => {
      mockEm.persist.mockImplementation(() => {
        throw new Error('Database error');
      });

      const options = {
        actionType: AuditActionType.DATA,
        action: AuditAction.DOCUMENT_CREATED,
        description: 'Test action',
      };

      // Should not throw error
      await expect(createAuditLog(mockUser, options)).resolves.toBeUndefined();

      expect(logger.error).toHaveBeenCalledWith({
        msg: 'Failed to create audit log',
        error: 'Database error',
        action: AuditAction.DOCUMENT_CREATED,
        userId: mockUser.id,
      });
    });

    it('should limit userAgent length to 500 chars', async () => {
      const longUserAgent = 'A'.repeat(1000);
      vi.mocked(mockRequest.headers.get).mockReturnValue(longUserAgent);

      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await createAuditLog(mockUser, {
        actionType: AuditActionType.DATA,
        action: AuditAction.DOCUMENT_CREATED,
        description: 'Test',
        userAgent: longUserAgent,
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          userAgent: 'A'.repeat(500),
        })
      );
    });

    it('should limit errorMessage length to 1000 chars', async () => {
      const longError = 'E'.repeat(2000);
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await createAuditLog(mockUser, {
        actionType: AuditActionType.DATA,
        action: AuditAction.DOCUMENT_CREATED,
        description: 'Test',
        errorMessage: longError,
        status: AuditStatus.FAILURE,
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          errorMessage: 'E'.repeat(1000),
        })
      );
    });

    it('should create audit log without user', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await createAuditLog(null, {
        actionType: AuditActionType.AUTH,
        action: AuditAction.LOGIN,
        description: 'System action',
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          user: undefined,
          userEmail: undefined,
          userRole: undefined,
        })
      );
    });

    it('should use SUCCESS status by default', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await createAuditLog(mockUser, {
        actionType: AuditActionType.DATA,
        action: AuditAction.DOCUMENT_CREATED,
        description: 'Test',
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          status: AuditStatus.SUCCESS,
        })
      );
    });
  });

  describe('createAuditLogFromRequest', () => {
    it('should extract context from request and create audit log', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await createAuditLogFromRequest(mockUser, mockRequest, {
        actionType: AuditActionType.DATA,
        action: AuditAction.DOCUMENT_UPDATED,
        description: 'Test from request',
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          ipAddress: '192.168.1.100',
          userAgent: 'TestAgent/1.0',
          sessionId: 'session-123',
          action: AuditAction.DOCUMENT_UPDATED,
        })
      );
    });

    it('should use context fields from request', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await createAuditLogFromRequest(mockUser, mockRequest, {
        actionType: AuditActionType.DATA,
        action: AuditAction.DOCUMENT_DELETED,
        description: 'Test from request',
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          ipAddress: '192.168.1.100', // From request
          userAgent: 'TestAgent/1.0', // From request
          sessionId: 'session-123', // From request
          action: AuditAction.DOCUMENT_DELETED,
        })
      );
    });
  });

  describe('logAdminAction', () => {
    it('should create admin audit log without request', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logAdminAction(mockUser, AuditAction.USER_CREATED, 'Created user');

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.ADMIN,
          action: AuditAction.USER_CREATED,
          description: 'Created user',
        })
      );
    });

    it('should create admin audit log from request', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logAdminAction(mockUser, AuditAction.USER_DELETED, 'Deleted user', mockRequest, {
        entityType: 'User',
        entityId: faker.string.uuid(),
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.ADMIN,
          action: AuditAction.USER_DELETED,
          description: 'Deleted user',
          entityType: 'User',
          ipAddress: '192.168.1.100',
        })
      );
    });

    it('should handle null user for admin actions', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logAdminAction(null, AuditAction.SETTINGS_UPDATED, 'System update');

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          user: undefined,
          actionType: AuditActionType.ADMIN,
        })
      );
    });
  });

  describe('logAuthAction', () => {
    it('should create auth audit log', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logAuthAction(mockUser, AuditAction.LOGIN, 'User logged in');

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.AUTH,
          action: AuditAction.LOGIN,
          description: 'User logged in',
        })
      );
    });

    it('should support auth with additional options', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logAuthAction(mockUser, AuditAction.LOGOUT, 'User logged out', mockRequest, {
        status: AuditStatus.SUCCESS,
        metadata: { logoutMethod: 'manual' },
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.AUTH,
          action: AuditAction.LOGOUT,
          description: 'User logged out',
          status: AuditStatus.SUCCESS,
          metadata: { logoutMethod: 'manual' },
          ipAddress: '192.168.1.100',
        })
      );
    });

    it('should log failed login attempts', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logAuthAction(null, AuditAction.LOGIN_FAILED, 'Invalid credentials', mockRequest, {
        status: AuditStatus.FAILURE,
        errorMessage: 'Invalid email or password',
      });

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.AUTH,
          action: AuditAction.LOGIN_FAILED,
          status: AuditStatus.FAILURE,
          errorMessage: 'Invalid email or password',
        })
      );
    });
  });

  describe('logSecurityEvent', () => {
    it('should create security audit log', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logSecurityEvent(mockUser, AuditAction.UNAUTHORIZED_ACCESS, 'Security breach attempt');

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.SECURITY,
          action: AuditAction.UNAUTHORIZED_ACCESS,
          description: 'Security breach attempt',
        })
      );
    });

    it('should include metadata in security events', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logSecurityEvent(
        mockUser,
        AuditAction.RATE_LIMIT_EXCEEDED,
        'Rate limit exceeded',
        mockRequest,
        {
          metadata: {
            ip: '192.168.1.100',
            endpoint: '/api/auth/login',
          },
        }
      );

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.SECURITY,
          action: AuditAction.RATE_LIMIT_EXCEEDED,
          metadata: {
            ip: '192.168.1.100',
            endpoint: '/api/auth/login',
          },
        })
      );
    });
  });

  describe('logDataAction', () => {
    it('should create data audit log', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      const entityId = faker.string.uuid();

      await logDataAction(
        mockUser,
        AuditAction.SUBSCRIPTION_CREATED,
        'Created subscription',
        'Subscription',
        entityId
      );

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.DATA,
          action: AuditAction.SUBSCRIPTION_CREATED,
          description: 'Created subscription',
          entityType: 'Subscription',
          entityId: entityId,
        })
      );
    });

    it('should work without entity details', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      await logDataAction(mockUser, AuditAction.SUBSCRIPTION_UPDATED, 'Bulk update');

      expect(mockEm.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.DATA,
          action: AuditAction.SUBSCRIPTION_UPDATED,
          description: 'Bulk update',
          entityType: undefined,
          entityId: undefined,
        })
      );
    });
  });

  describe('queryAuditLogs', () => {
    beforeEach(() => {
      const mockLogs = [
        { id: faker.string.uuid(), createdAt: new Date() },
        { id: faker.string.uuid(), createdAt: new Date() },
      ];
      mockEm.findAndCount.mockResolvedValue([mockLogs, mockLogs.length]);
    });

    it('should query audit logs with default filters', async () => {
      const result = await queryAuditLogs({});

      expect(mockEm.findAndCount).toHaveBeenCalledWith(
        AuditLogEntity,
        {},
        expect.objectContaining({
          orderBy: { createdAt: 'DESC' },
          limit: 50,
          offset: 0,
        })
      );

      expect(result.logs).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should filter by userId', async () => {
      const userId = faker.string.uuid();
      await queryAuditLogs({ userId });

      expect(mockEm.findAndCount).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          userId,
        }),
        expect.any(Object)
      );
    });

    it('should filter by actionType', async () => {
      await queryAuditLogs({ actionType: AuditActionType.AUTH });

      expect(mockEm.findAndCount).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          actionType: AuditActionType.AUTH,
        }),
        expect.any(Object)
      );
    });

    it('should filter by status', async () => {
      await queryAuditLogs({ status: AuditStatus.FAILURE });

      expect(mockEm.findAndCount).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          status: AuditStatus.FAILURE,
        }),
        expect.any(Object)
      );
    });

    it('should filter by date range', async () => {
      const startDate = new Date('2025-01-01');
      const endDate = new Date('2025-01-31');

      await queryAuditLogs({ startDate, endDate });

      expect(mockEm.findAndCount).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          createdAt: {
            $gte: startDate,
            $lte: endDate,
          },
        }),
        expect.any(Object)
      );
    });

    it('should support pagination', async () => {
      await queryAuditLogs({ limit: 10, offset: 20 });

      expect(mockEm.findAndCount).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.any(Object),
        expect.objectContaining({
          limit: 10,
          offset: 20,
        })
      );
    });

    it('should filter by multiple criteria simultaneously', async () => {
      const userId = faker.string.uuid();
      await queryAuditLogs({
        userId,
        actionType: AuditActionType.ADMIN,
        status: AuditStatus.SUCCESS,
        limit: 25,
      });

      expect(mockEm.findAndCount).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          userId,
          actionType: AuditActionType.ADMIN,
          status: AuditStatus.SUCCESS,
        }),
        expect.objectContaining({
          limit: 25,
          offset: 0,
        })
      );
    });
  });

  describe('All Audit Actions', () => {
    it('should support all action types', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      // Test all action types
      const actionTypes = [
        AuditActionType.ADMIN,
        AuditActionType.AUTH,
        AuditActionType.SECURITY,
        AuditActionType.DATA,
      ];

      for (const actionType of actionTypes) {
        await createAuditLog(mockUser, {
          actionType,
          action: AuditAction.DOCUMENT_CREATED,
          description: `Test ${actionType}`,
        });

        expect(mockEm.create).toHaveBeenCalledWith(
          AuditLogEntity,
          expect.objectContaining({ actionType })
        );
      }
    });
  });

  describe('All Audit Status Values', () => {
    it('should support all status values', async () => {
      const mockAuditLog = { id: faker.string.uuid() };
      mockEm.create.mockReturnValue(mockAuditLog);

      const statuses = [AuditStatus.SUCCESS, AuditStatus.FAILURE];

      for (const status of statuses) {
        await createAuditLog(mockUser, {
          actionType: AuditActionType.DATA,
          action: AuditAction.DOCUMENT_CREATED,
          description: `Test ${status}`,
          status,
        });

        expect(mockEm.create).toHaveBeenCalledWith(
          AuditLogEntity,
          expect.objectContaining({ status })
        );
      }
    });
  });
});
