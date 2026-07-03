import { describe, it, expect } from 'vitest';
import {
  validateBody,
  validateQuery,
  loginSchema,
  createCategorySchema,
  createSubscriptionSchema,
  createReminderSchema,
  idSchema,
  updateSubscriptionSchema,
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

  describe('createSubscriptionSchema', () => {
    it('should allow an unknown amount with a date-only billing date', () => {
      const data = {
        name: 'JetBrains',
        amount: null,
        amountUnknown: true,
        currency: 'EUR',
        billingCycle: 'yearly',
        billingDate: '2027-07-03',
        dryRun: true,
      };

      const result = createSubscriptionSchema.safeParse(data);

      expect(result.success).toBe(true);
    });

    it('should require a date source when startDate is omitted', () => {
      const data = {
        name: 'JetBrains',
        amount: null,
        amountUnknown: true,
        currency: 'EUR',
        billingCycle: 'yearly',
      };

      const result = createSubscriptionSchema.safeParse(data);

      expect(result.success).toBe(false);
    });
  });

  describe('date-only parsing (dateSchema)', () => {
    it('should parse a date-only startDate as noon UTC, preserving the calendar day', () => {
      const data = {
        name: 'Netflix',
        amount: 9.99,
        currency: 'USD',
        billingCycle: 'monthly',
        startDate: '2026-07-10',
      };

      const result = createSubscriptionSchema.safeParse(data);

      expect(result.success).toBe(true);
      if (result.success) {
        const parsed = result.data.startDate as Date;
        // Noon UTC keeps the calendar date stable regardless of server offset.
        expect(parsed.toISOString()).toBe('2026-07-10T12:00:00.000Z');
        expect(parsed.getUTCDate()).toBe(10);
      }
    });

    it('should still preserve full date-time strings', () => {
      const data = {
        title: 'Renew',
        dueDate: '2026-07-10T08:30:00.000Z',
      };

      const result = createReminderSchema.safeParse(data);

      expect(result.success).toBe(true);
      if (result.success) {
        expect((result.data.dueDate as Date).toISOString()).toBe('2026-07-10T08:30:00.000Z');
      }
    });
  });

  describe('updateSubscriptionSchema', () => {
    it('should allow clearing the amount when marking it unknown', () => {
      const data = {
        amount: null,
        amountUnknown: true,
      };

      const result = updateSubscriptionSchema.safeParse(data);

      expect(result.success).toBe(true);
    });
  });
});
