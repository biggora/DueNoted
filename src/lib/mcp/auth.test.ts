/**
 * MCP Authentication Unit Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  validateMcpAuth,
  canWrite,
  canRead,
  hasMcpScope,
  mcpScopesForPermission,
} from '@/lib/mcp/auth';
import { validateApiKey } from '@/lib/api-key';
import { ApiKeyPermission } from '@/entities/ApiKey.entity';
import { NextRequest } from 'next/server';

// Mock the API key validation
vi.mock('@/lib/api-key', () => ({
  validateApiKey: vi.fn(),
}));

describe('MCP Authentication', () => {
  const mockValidateApiKey = vi.mocked(validateApiKey);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return null when no API key is provided', async () => {
    const req = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-api-key') return null;
          if (name === 'authorization') return null;
          return null;
        }),
      },
    } as unknown as NextRequest;

    const result = await validateMcpAuth(req);

    expect(result).toBeNull();
    expect(mockValidateApiKey).not.toHaveBeenCalled();
  });

  it('should return null when API key is invalid', async () => {
    mockValidateApiKey.mockResolvedValue(null);

    const req = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-api-key') return 'invalid-key';
          return null;
        }),
      },
    } as unknown as NextRequest;

    const result = await validateMcpAuth(req);

    expect(result).toBeNull();
    expect(mockValidateApiKey).toHaveBeenCalledWith('invalid-key');
  });

  it('should return auth result when API key is read-only', async () => {
    mockValidateApiKey.mockResolvedValue({
      userId: 'user-123',
      role: 'user',
      permission: ApiKeyPermission.READ_ONLY,
    });

    const req = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-api-key') return 'read-only-key';
          return null;
        }),
      },
    } as unknown as NextRequest;

    const result = await validateMcpAuth(req);

    expect(result).toEqual({
      userId: 'user-123',
      role: 'user',
      permission: ApiKeyPermission.READ_ONLY,
    });
  });

  it('should return auth result for valid API key with SYNC permission', async () => {
    mockValidateApiKey.mockResolvedValue({
      userId: 'user-123',
      role: 'user',
      permission: ApiKeyPermission.SYNC,
    });

    const req = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-api-key') return 'sync-key';
          return null;
        }),
      },
    } as unknown as NextRequest;

    const result = await validateMcpAuth(req);

    expect(result).toEqual({
      userId: 'user-123',
      role: 'user',
      permission: ApiKeyPermission.SYNC,
    });
  });

  it('should return auth result for valid API key with FULL_ACCESS permission', async () => {
    mockValidateApiKey.mockResolvedValue({
      userId: 'user-123',
      role: 'user',
      permission: ApiKeyPermission.FULL_ACCESS,
    });

    const req = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-api-key') return 'full-access-key';
          return null;
        }),
      },
    } as unknown as NextRequest;

    const result = await validateMcpAuth(req);

    expect(result).toEqual({
      userId: 'user-123',
      role: 'user',
      permission: ApiKeyPermission.FULL_ACCESS,
    });
  });

  it('should extract API key from Authorization header with Bearer prefix', async () => {
    mockValidateApiKey.mockResolvedValue({
      userId: 'user-123',
      role: 'user',
      permission: ApiKeyPermission.FULL_ACCESS,
    });

    const req = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-api-key') return null;
          if (name === 'authorization') return 'Bearer bearer-key';
          return null;
        }),
      },
    } as unknown as NextRequest;

    const result = await validateMcpAuth(req);

    expect(result).toEqual({
      userId: 'user-123',
      role: 'user',
      permission: ApiKeyPermission.FULL_ACCESS,
    });
    expect(mockValidateApiKey).toHaveBeenCalledWith('bearer-key');
  });

  describe('canWrite', () => {
    it('should return true for FULL_ACCESS permission', () => {
      const auth = {
        userId: 'user-123',
        role: 'user',
        permission: ApiKeyPermission.FULL_ACCESS,
      };

      expect(canWrite(auth)).toBe(true);
    });

    it('should return false for SYNC permission', () => {
      const auth = {
        userId: 'user-123',
        role: 'user',
        permission: ApiKeyPermission.SYNC,
      };

      expect(canWrite(auth)).toBe(false);
    });
  });

  describe('canRead', () => {
    it('should return true for READ_ONLY permission', () => {
      const auth = {
        userId: 'user-123',
        role: 'user',
        permission: ApiKeyPermission.READ_ONLY,
      };

      expect(canRead(auth)).toBe(true);
    });

    it('should return true for SYNC permission', () => {
      const auth = {
        userId: 'user-123',
        role: 'user',
        permission: ApiKeyPermission.SYNC,
      };

      expect(canRead(auth)).toBe(true);
    });

    it('should return true for FULL_ACCESS permission', () => {
      const auth = {
        userId: 'user-123',
        role: 'user',
        permission: ApiKeyPermission.FULL_ACCESS,
      };

      expect(canRead(auth)).toBe(true);
    });
  });

  describe('MCP scopes', () => {
    it('maps READ_ONLY to subscription read scope only', () => {
      expect(mcpScopesForPermission(ApiKeyPermission.READ_ONLY)).toEqual(['subscriptions:read']);
    });

    it('allows scope checks against authenticated MCP users', () => {
      const auth = {
        userId: 'user-123',
        role: 'user',
        permission: ApiKeyPermission.SYNC,
      };

      expect(hasMcpScope(auth, 'subscriptions:create')).toBe(true);
      expect(hasMcpScope(auth, 'subscriptions:update')).toBe(false);
    });
  });
});
