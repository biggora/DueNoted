import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import { DatabaseContainer } from './DatabaseContainer';
import { DatabaseType } from './types/DatabaseType';

// Test directory for SQLite tests
const TEST_DATA_DIR = join(process.cwd(), 'data', 'test-sqlite-init');
const TEST_DB_PATH = join(TEST_DATA_DIR, 'test.db');

describe('DatabaseContainer - SQLite Initialization', () => {
  beforeEach(() => {
    // Clean up test directory before each test
    if (existsSync(TEST_DATA_DIR)) {
      rmSync(TEST_DATA_DIR, { recursive: true, force: true });
    }
  });

  afterEach(() => {
    // Clean up test directory after each test
    if (existsSync(TEST_DATA_DIR)) {
      rmSync(TEST_DATA_DIR, { recursive: true, force: true });
    }
  });

  describe('ensureSqliteDirectory', () => {
    it('should create directory if it does not exist', () => {
      expect(existsSync(TEST_DATA_DIR)).toBe(false);

      DatabaseContainer.ensureSqliteDirectory(TEST_DB_PATH);

      expect(existsSync(TEST_DATA_DIR)).toBe(true);
    });

    it('should not throw if directory already exists', () => {
      mkdirSync(TEST_DATA_DIR, { recursive: true });
      expect(existsSync(TEST_DATA_DIR)).toBe(true);

      expect(() => {
        DatabaseContainer.ensureSqliteDirectory(TEST_DB_PATH);
      }).not.toThrow();
    });

    it('should create nested directories recursively', () => {
      const nestedPath = join(TEST_DATA_DIR, 'nested', 'deep', 'db.sqlite');

      DatabaseContainer.ensureSqliteDirectory(nestedPath);

      expect(existsSync(join(TEST_DATA_DIR, 'nested', 'deep'))).toBe(true);
    });

    it('should handle relative paths correctly', () => {
      const relativePath = './data/test-sqlite-init/relative.db';

      DatabaseContainer.ensureSqliteDirectory(relativePath);

      const expectedDir = resolve(process.cwd(), './data/test-sqlite-init');
      expect(existsSync(expectedDir)).toBe(true);
    });

    it('should handle absolute paths correctly', () => {
      const absolutePath = resolve(process.cwd(), 'data/test-sqlite-init/absolute.db');

      DatabaseContainer.ensureSqliteDirectory(absolutePath);

      expect(existsSync(TEST_DATA_DIR)).toBe(true);
    });
  });

  describe('validateSqliteFile', () => {
    it('should return exists: false when file does not exist', () => {
      mkdirSync(TEST_DATA_DIR, { recursive: true });

      const result = DatabaseContainer.validateSqliteFile(TEST_DB_PATH);

      expect(result.exists).toBe(false);
      expect(result.path).toBe(resolve(process.cwd(), TEST_DB_PATH));
    });

    it('should return exists: true when file exists', () => {
      mkdirSync(TEST_DATA_DIR, { recursive: true });
      // Create empty file to simulate existing database
      writeFileSync(TEST_DB_PATH, '');

      const result = DatabaseContainer.validateSqliteFile(TEST_DB_PATH);

      expect(result.exists).toBe(true);
      expect(result.path).toBe(resolve(process.cwd(), TEST_DB_PATH));
    });
  });

  describe('SQLite initialization flow', () => {
    it('should handle SQLite config type correctly', () => {
      const sqliteConfig = {
        type: DatabaseType.SQLITE as const,
        path: TEST_DB_PATH,
        debug: false,
      };

      expect(sqliteConfig.type).toBe(DatabaseType.SQLITE);
      expect(sqliteConfig.path).toBe(TEST_DB_PATH);
    });

    it('should ensure directory exists before validation', () => {
      expect(existsSync(TEST_DATA_DIR)).toBe(false);

      // First ensure directory
      DatabaseContainer.ensureSqliteDirectory(TEST_DB_PATH);

      // Then validate file
      const result = DatabaseContainer.validateSqliteFile(TEST_DB_PATH);

      expect(existsSync(TEST_DATA_DIR)).toBe(true);
      expect(result.exists).toBe(false); // File doesn't exist yet, but directory does
    });
  });
});

describe('DatabaseContainer - Container/Docker scenario', () => {
  const CONTAINER_DATA_DIR = join(process.cwd(), 'data', 'container-test');
  const CONTAINER_DB_PATH = join(CONTAINER_DATA_DIR, 'duenoted.db');

  beforeEach(() => {
    if (existsSync(CONTAINER_DATA_DIR)) {
      rmSync(CONTAINER_DATA_DIR, { recursive: true, force: true });
    }
  });

  afterEach(() => {
    if (existsSync(CONTAINER_DATA_DIR)) {
      rmSync(CONTAINER_DATA_DIR, { recursive: true, force: true });
    }
  });

  it('should create data directory when starting fresh container', () => {
    // Simulate fresh container start - no data directory exists
    expect(existsSync(CONTAINER_DATA_DIR)).toBe(false);

    // This is what happens during DatabaseContainer.initialize() for SQLite
    DatabaseContainer.ensureSqliteDirectory(CONTAINER_DB_PATH);

    // Directory should now exist for MikroORM to create the database file
    expect(existsSync(CONTAINER_DATA_DIR)).toBe(true);
  });

  it('should handle existing data directory from volume mount', () => {
    // Simulate container with mounted volume - directory exists
    mkdirSync(CONTAINER_DATA_DIR, { recursive: true });
    expect(existsSync(CONTAINER_DATA_DIR)).toBe(true);

    // Should not throw when directory already exists
    expect(() => {
      DatabaseContainer.ensureSqliteDirectory(CONTAINER_DB_PATH);
    }).not.toThrow();
  });

  it('should handle existing database file from previous container run', () => {
    // Simulate container restart with existing database
    mkdirSync(CONTAINER_DATA_DIR, { recursive: true });
    writeFileSync(CONTAINER_DB_PATH, 'SQLite format 3'); // Simulate SQLite file header

    const result = DatabaseContainer.validateSqliteFile(CONTAINER_DB_PATH);

    expect(result.exists).toBe(true);
    // MikroORM will run migrations on an existing database
  });

  it('should support default data path from environment', () => {
    // Default path from docker-compose: ./data/duenoted.db
    const defaultPath = './data/duenoted.db';
    // This test verifies the path resolution works correctly
    const absolutePath = resolve(process.cwd(), defaultPath);
    expect(absolutePath.includes('data')).toBe(true);
    expect(absolutePath.endsWith('duenoted.db')).toBe(true);
  });
});
