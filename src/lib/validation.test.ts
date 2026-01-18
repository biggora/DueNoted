import { describe, it, expect } from 'vitest';
import {
  validateBody,
  validateQuery,
  loginSchema,
  createCategorySchema,
  idSchema,
} from './validation';
import { ZodError, z } from 'zod';

describe('validation', () => {
  describe('validateBody', () => {
    it('should return parsed body if valid', () => {
      const schema = z.object({ name: z.string() });
      const body = { name: 'Test' };
      const result = validateBody(schema, body);
      expect(result).toEqual(body);
    });

    it('should throw ZodError if invalid', () => {
      const schema = z.object({ name: z.string() });
      const body = { name: 123 };
      expect(() => validateBody(schema, body)).toThrow(ZodError);
    });
  });

  describe('validateQuery', () => {
    it('should parse URLSearchParams correctly', () => {
      const schema = z.object({ page: z.coerce.number() });
      const params = new URLSearchParams('page=2');
      const result = validateQuery(schema, params);
      expect(result).toEqual({ page: 2 });
    });
  });

  describe('idSchema', () => {
    it('should validate UUIDs', () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000';
      expect(idSchema.safeParse(validUuid).success).toBe(true);
      expect(idSchema.safeParse('not-a-uuid').success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('should validate correct login data', () => {
      const data = { email: 'test@example.com', password: 'password123' };
      expect(loginSchema.safeParse(data).success).toBe(true);
    });

    it('should fail on invalid email', () => {
      const data = { email: 'invalid-email', password: 'password123' };
      expect(loginSchema.safeParse(data).success).toBe(false);
    });
  });

  describe('createCategorySchema', () => {
    it('should validate correct category data', () => {
      const data = { name: 'Work', color: '#FF0000' };
      expect(createCategorySchema.safeParse(data).success).toBe(true);
    });

    it('should fail on invalid color hex', () => {
      const data = { name: 'Work', color: 'red' };
      expect(createCategorySchema.safeParse(data).success).toBe(false);
    });
  });
});
