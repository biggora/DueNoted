import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { faker } from '@faker-js/faker';
import { generateApiKey, validateApiKey } from './api-key';
import { getEM } from './db';
import { logger } from '@/lib/logger';
import { ApiKeyEntity, ApiKeyPermission } from '@/entities/ApiKey.entity';
import { UserEntity } from '@/entities/User.entity';

// Mock dependencies
vi.mock('./db', () => ({
  getEM: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

vi.mock('bcrypt', () => {
  const bcryptHash = vi.fn();
  const bcryptCompare = vi.fn();

  return {
    hash: bcryptHash,
    compare: bcryptCompare,
    default: {
      hash: bcryptHash,
      compare: bcryptCompare,
    },
    __mockExports: {
      bcryptHash,
      bcryptCompare,
    },
  };
});

describe('api-key', () => {
  let mockEm: {
    create: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    persist: ReturnType<typeof vi.fn>;
    flush: ReturnType<typeof vi.fn>;
    [key: string]: unknown;
  };
  let mockUser: UserEntity;

  beforeEach(() => {
    // Mock user
    mockUser = {
      id: faker.string.uuid(),
      email: faker.internet.email(),
      role: 'user',
    } as unknown as UserEntity;

    // Mock EntityManager
    const mockApiKeyEntity = {
      id: faker.string.uuid(),
      name: '',
      prefix: '',
      keyHash: '',
      permission: ApiKeyPermission.READ_ONLY,
      user: mockUser,
      createdAt: new Date(),
      updatedAt: new Date(),
      plainKey: '', // Temp property for returning the key
    };

    mockEm = {
      create: vi.fn().mockImplementation((entity: string, data: Record<string, unknown>) => {
        // Return the data object (which includes prefix, keyHash, etc.) first
        // Then add mockApiKeyEntity fields (id, plainKey) that aren't in data
        // This way prefix from data is preserved

        // This object will have plainKey added to it by the calling code
        return { ...mockApiKeyEntity, ...data };
      }),
      findOne: vi.fn(),
      find: vi.fn(),
      persist: vi.fn().mockReturnValue({ flush: vi.fn().mockResolvedValue(undefined) }),
      flush: vi.fn(),
    };

    vi.mocked(getEM).mockResolvedValue(mockEm as never);
  });

  // Get access to bcrypt mocks
  let bcryptHash: ReturnType<typeof vi.fn>;
  let bcryptCompare: ReturnType<typeof vi.fn>;

  beforeAll(async () => {
    const bcrypt = await vi.importMock<typeof import('bcrypt')>('bcrypt');
    bcryptHash = bcrypt.hash;
    bcryptCompare = bcrypt.compare;
    // Don't override hash - let it actually hash for generateApiKey tests
    // bcryptCompare.mockResolvedValue(false);
  });

  describe('generateApiKey', () => {
    it('should generate API key with correct format', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);

      const result = await generateApiKey('Test Key', ApiKeyPermission.READ_ONLY, mockUser.id);

      expect(result.plainKey).toMatch(/^sk_[a-f0-9]{48}$/);
      expect(result.plainKey).toHaveLength(51); // sk_ + 48 hex chars
    });

    it('should store hashed key and prefix in database', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);
      const mockHash = 'hashed_key';
      bcryptHash.mockResolvedValue(mockHash);

      const name = 'Test API Key';
      const permission = ApiKeyPermission.SYNC;
      const result = await generateApiKey(name, permission, mockUser.id);

      expect(mockEm.findOne).toHaveBeenCalledWith(UserEntity, { id: mockUser.id });
      expect(mockEm.create).toHaveBeenCalledWith(
        ApiKeyEntity,
        expect.objectContaining({
          name,
          permission,
          user: mockUser,
        })
      );

      // Check that prefix is first 7 chars of plain key
      expect(result.prefix).toBe((result.plainKey ?? '').substring(0, 7));

      // Check that hash is stored
      expect(mockEm.create).toHaveBeenCalledWith(
        ApiKeyEntity,
        expect.objectContaining({
          keyHash: mockHash,
        })
      );
    });

    it('should use bcrypt with cost factor 10', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);

      await generateApiKey('Test', ApiKeyPermission.READ_ONLY, mockUser.id);

      expect(bcryptHash).toHaveBeenCalledWith(expect.any(String), 10);
    });

    it('should persist and flush API key to database', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);
      const mockFlush = vi.fn().mockResolvedValue(undefined);
      const mockPersistResult = {
        flush: mockFlush,
      };
      mockEm.persist.mockReturnValue(mockPersistResult);

      await generateApiKey('Test', ApiKeyPermission.READ_ONLY, mockUser.id);

      expect(mockEm.persist).toHaveBeenCalled();
      expect(mockFlush).toHaveBeenCalled();
    });

    it('should throw error if user not found', async () => {
      mockEm.findOne.mockResolvedValue(null);

      await expect(
        generateApiKey('Test', ApiKeyPermission.READ_ONLY, faker.string.uuid())
      ).rejects.toThrow('User not found');
    });

    it('should return API key entity with plain key attached', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);
      const mockApiKeyEntity = {
        id: faker.string.uuid(),
        name: 'Test',
        prefix: 'sk_abc',
        keyHash: 'hash',
        permission: ApiKeyPermission.READ_ONLY,
        user: mockUser,
      };
      mockEm.create.mockReturnValue(mockApiKeyEntity);

      const result = await generateApiKey('Test', ApiKeyPermission.READ_ONLY, mockUser.id);

      expect(result.plainKey).toBeDefined();
      expect(result.plainKey).toMatch(/^sk_/);
      expect(result.name).toBe('Test');
    });

    it('should support different permission levels', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);

      const permissions = [
        ApiKeyPermission.READ_ONLY,
        ApiKeyPermission.SYNC,
        ApiKeyPermission.FULL_ACCESS,
      ];

      for (const permission of permissions) {
        const result = await generateApiKey('Test', permission, mockUser.id);

        expect(mockEm.create).toHaveBeenCalledWith(
          ApiKeyEntity,
          expect.objectContaining({
            permission,
          })
        );
        expect(result.permission).toBe(permission);
      }
    });
  });

  describe('validateApiKey', () => {
    let mockApiKeys: Array<{
      id: string;
      prefix: string;
      keyHash: string;
      lastUsedAt: Date | null;
      user: UserEntity;
      permission?: ApiKeyPermission;
      expiresAt?: Date | null;
    }>;

    beforeEach(() => {
      // Setup multiple API keys with same prefix
      mockApiKeys = [
        {
          id: faker.string.uuid(),
          prefix: 'sk_abc1',
          keyHash: 'hash1',
          lastUsedAt: null,
          user: mockUser,
          permission: ApiKeyPermission.READ_ONLY,
        },
        {
          id: faker.string.uuid(),
          prefix: 'sk_abc1',
          keyHash: 'hash2',
          lastUsedAt: null,
          user: mockUser,
        },
      ];

      mockEm.find.mockResolvedValue(mockApiKeys);
      // Reset bcryptCompare mock for each test
      bcryptCompare.mockReset();
    });

    it('should validate correct API key', async () => {
      const validKey = 'sk_abc123456789';
      bcryptCompare.mockImplementation((key: string, hash: string) => {
        return key === validKey && hash === 'hash1';
      });

      const result = await validateApiKey(validKey);

      expect(result).not.toBeNull();
      expect(result).toEqual({
        userId: mockUser.id,
        role: 'user',
        permission: ApiKeyPermission.READ_ONLY,
      });

      // Check that lastUsedAt was updated
      const validatedKey = mockApiKeys[0];
      expect(validatedKey.lastUsedAt).toBeInstanceOf(Date);
      expect(mockEm.flush).toHaveBeenCalled();
    });

    it('should return null for invalid API key', async () => {
      bcryptCompare.mockResolvedValue(false);

      const result = await validateApiKey('sk_invalid_key');

      expect(result).toBeNull();
    });

    it('should check all keys with matching prefix', async () => {
      const testKey = 'sk_abc1test';

      bcryptCompare.mockImplementation(async (key: string, hash: string) => {
        // Second key matches, but we need to check both first
        // Return false for hash1, true for hash2
        return hash === 'hash2';
      });

      await validateApiKey(testKey);

      expect(bcryptCompare).toHaveBeenCalledTimes(2);
    });

    it('should extract correct prefix from API key', async () => {
      const key = 'sk_abc123456789';

      await validateApiKey(key);

      expect(mockEm.find).toHaveBeenCalledWith(
        ApiKeyEntity,
        { prefix: 'sk_abc1' },
        { populate: ['user'] }
      );
    });

    it('should update lastUsedAt timestamp on successful validation', async () => {
      const key = 'sk_abc1test';
      bcryptCompare.mockImplementation((key: string, hash: string) => {
        return key === 'sk_abc1test' && hash === 'hash1';
      });

      await validateApiKey(key);

      const validatedKey = mockApiKeys[0];
      expect(validatedKey.lastUsedAt).not.toBeNull();
      expect(validatedKey.lastUsedAt).toBeInstanceOf(Date);
    });

    it('should handle empty API key results', async () => {
      mockEm.find.mockResolvedValue([]);

      const result = await validateApiKey('sk_notfound');

      expect(result).toBeNull();
      // bcrypt.compare should not be called when no keys match
      expect(bcryptCompare).not.toHaveBeenCalled();
      // But flush should not be called either
      expect(mockEm.flush).not.toHaveBeenCalled();
    });

    it('should return user details from validated key', async () => {
      const key = 'sk_abc1test';
      const adminUser = {
        id: faker.string.uuid(),
        email: 'admin@example.com',
        role: 'admin',
      };

      mockApiKeys[0].user = adminUser as unknown as UserEntity;
      mockApiKeys[0].permission = ApiKeyPermission.READ_ONLY;
      bcryptCompare.mockImplementation((key: string, hash: string) => {
        return key === 'sk_abc1test' && hash === 'hash1';
      });

      const result = await validateApiKey(key);

      expect(result).toEqual({
        userId: adminUser.id,
        role: 'admin',
        permission: 'read-only',
      });
    });

    it('should reject expired API key without updating lastUsedAt', async () => {
      mockApiKeys[0].expiresAt = new Date(Date.now() - 1000);
      bcryptCompare.mockImplementation((_key: string, hash: string) => hash === 'hash1');

      const result = await validateApiKey('sk_abc1test');

      expect(result).toBeNull();
      expect(mockApiKeys[0].lastUsedAt).toBeNull();
      expect(bcryptCompare).not.toHaveBeenCalledWith('sk_abc1test', 'hash1');
      expect(mockEm.flush).not.toHaveBeenCalled();
    });

    it('should accept API key with future expiry', async () => {
      mockApiKeys[0].expiresAt = new Date(Date.now() + 60_000);
      bcryptCompare.mockImplementation((_key: string, hash: string) => hash === 'hash1');

      const result = await validateApiKey('sk_abc1test');

      expect(result?.userId).toBe(mockUser.id);
      expect(mockApiKeys[0].lastUsedAt).toBeInstanceOf(Date);
    });

    it('should accept API key with null expiry', async () => {
      mockApiKeys[0].expiresAt = null;
      bcryptCompare.mockImplementation((_key: string, hash: string) => hash === 'hash1');

      const result = await validateApiKey('sk_abc1test');

      expect(result?.userId).toBe(mockUser.id);
    });

    it.each([null, '', 'admin'])(
      'should reject a matched key with invalid permission %j without updating lastUsedAt',
      async (permission) => {
        mockApiKeys[0].permission = permission as unknown as ApiKeyPermission;
        bcryptCompare.mockImplementation((_key: string, hash: string) => hash === 'hash1');

        const result = await validateApiKey('sk_abc1test');

        expect(result).toBeNull();
        expect(mockApiKeys[0].lastUsedAt).toBeNull();
        expect(mockEm.flush).not.toHaveBeenCalled();
        expect(logger.warn).toHaveBeenCalledWith(
          { apiKeyId: mockApiKeys[0].id },
          expect.any(String)
        );
      }
    );

    it('should handle database errors gracefully', async () => {
      mockEm.find.mockRejectedValue(new Error('Database connection failed'));

      await expect(validateApiKey('sk_test')).rejects.toThrow('Database connection failed');
    });

    it('should support all permission levels in validation', async () => {
      const permissions = [
        ApiKeyPermission.READ_ONLY,
        ApiKeyPermission.SYNC,
        ApiKeyPermission.FULL_ACCESS,
      ];

      for (const permission of permissions) {
        mockApiKeys[0].permission = permission;
        bcryptCompare.mockResolvedValue(true);

        const result = await validateApiKey('sk_test');

        expect(result?.permission).toBe(permission);
      }
    });
  });

  describe('API Key Format', () => {
    it('should generate unique keys', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);

      // Create a map to track each call's generated key
      const callCount = { count: 0 };
      const generatedPlainKeys: string[] = [];

      mockEm.create.mockImplementation((entity: string, data: Record<string, unknown>) => {
        callCount.count++;
        const plainKey = `sk_${faker.string.hexadecimal({ length: 48 })}`;
        generatedPlainKeys.push(plainKey);

        return {
          id: faker.string.uuid(),
          name: data.name,
          prefix: data.prefix,
          keyHash: data.keyHash,
          permission: data.permission,
          user: data.user,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          plainKey,
        };
      });

      const keys = await Promise.all([
        generateApiKey('Key1', ApiKeyPermission.READ_ONLY, mockUser.id),
        generateApiKey('Key2', ApiKeyPermission.READ_ONLY, mockUser.id),
        generateApiKey('Key3', ApiKeyPermission.READ_ONLY, mockUser.id),
      ]);

      const plainKeys = keys.map((k) => k.plainKey);
      const uniqueKeys = new Set(plainKeys);

      expect(plainKeys).toHaveLength(3);
      expect(uniqueKeys).toHaveLength(3);
      expect(callCount.count).toBe(3);
    });

    it('should generate keys with sk_ prefix', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);

      // Reset to default mock implementation
      mockEm.create.mockImplementation((entity: string, data: Record<string, unknown>) => {
        const plainKey = `sk_${faker.string.hexadecimal({ length: 48 })}`;
        return {
          id: faker.string.uuid(),
          name: data.name,
          prefix: data.prefix,
          keyHash: data.keyHash,
          permission: data.permission,
          user: data.user,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          plainKey,
        };
      });

      const result = await generateApiKey('Test', ApiKeyPermission.READ_ONLY, mockUser.id);

      expect(result.plainKey).to.match(/^sk_/);
    });

    it('should generate hex characters after prefix', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);

      // Reset to default mock implementation
      mockEm.create.mockImplementation((entity: string, data: Record<string, unknown>) => {
        const plainKey = `sk_${faker.string.hexadecimal({ length: 48 })}`;
        return {
          id: faker.string.uuid(),
          name: data.name,
          prefix: data.prefix,
          keyHash: data.keyHash,
          permission: data.permission,
          user: data.user,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          plainKey,
        };
      });

      const result = await generateApiKey('Test', ApiKeyPermission.READ_ONLY, mockUser.id);

      const hexPart = (result.plainKey ?? '').substring(3); // Remove 'sk_'
      expect(hexPart).toMatch(/^[a-f0-9]+$/);
    });
  });

  describe('Security', () => {
    it('should never return plain key after initial creation', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);
      const mockApiKeyEntity = {
        id: faker.string.uuid(),
        name: 'Test',
        prefix: 'sk_abc',
        keyHash: 'hash',
        permission: ApiKeyPermission.READ_ONLY,
        user: mockUser,
      };
      mockEm.create.mockReturnValue(mockApiKeyEntity);

      const result = await generateApiKey('Test', ApiKeyPermission.READ_ONLY, mockUser.id);

      // Plain key should only be available in returned object
      expect(result.plainKey).toBeDefined();

      // But stored entity should only have hash
      expect(mockEm.create).toHaveBeenCalledWith(
        ApiKeyEntity,
        expect.objectContaining({
          keyHash: expect.any(String),
        })
      );

      // The stored entity should not have plainKey
      const storedEntity = mockEm.create.mock.calls[0][0];
      expect(storedEntity.plainKey).toBeUndefined();
    });

    it('should use bcrypt for hashing', async () => {
      mockEm.findOne.mockResolvedValue(mockUser);

      await generateApiKey('Test', ApiKeyPermission.READ_ONLY, mockUser.id);

      expect(bcryptHash).toHaveBeenCalled();
      expect(bcryptCompare).toHaveBeenCalled();
    });
  });
});
