import { describe, it, expect } from 'vitest';
import { AppError, ValidationError, AuthError, ForbiddenError, NotFoundError } from './errors';

describe('errors', () => {
  it('AppError should have correct properties', () => {
    const error = new AppError(500, 'Test error', 'TEST_CODE');
    expect(error.statusCode).toBe(500);
    expect(error.message).toBe('Test error');
    expect(error.code).toBe('TEST_CODE');
    expect(error.name).toBe('AppError');
  });

  it('ValidationError should have status 400', () => {
    const error = new ValidationError('Invalid input');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('Invalid input');
  });

  it('AuthError should have status 401', () => {
    const error = new AuthError();
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('AUTH_ERROR');
    expect(error.message).toBe('Unauthorized');
  });

  it('ForbiddenError should have status 403', () => {
    const error = new ForbiddenError();
    expect(error.statusCode).toBe(403);
    expect(error.code).toBe('FORBIDDEN_ERROR');
    expect(error.message).toBe('Forbidden');
  });

  it('NotFoundError should have status 404', () => {
    const error = new NotFoundError();
    expect(error.statusCode).toBe(404);
    expect(error.code).toBe('NOT_FOUND_ERROR');
    expect(error.message).toBe('Resource not found');
  });
});
