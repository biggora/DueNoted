import { describe, it, expect, vi } from 'vitest';
import { apiHandler } from './api-wrapper';
import { AppError } from './errors';
import { ZodError, type ZodIssue } from 'zod';
import { NextResponse } from 'next/server';

vi.mock('next/server', () => ({
  NextResponse: {
    json: vi.fn((data, init) => ({
      ...init,
      json: async () => data,
      status: init?.status ?? 200,
    })),
  },
}));

describe('api-wrapper', () => {
  it('should return successfully when the handler succeeds', async () => {
    const mockResponse = { data: 'ok' } as unknown as Response;
    const handler = vi.fn().mockResolvedValue(mockResponse);
    const wrapped = apiHandler(handler);

    const req = new Request('http://localhost');
    const context = { params: Promise.resolve({}) };

    const result = await wrapped(req, context);
    expect(result).toBe(mockResponse);
  });

  it('should handle ZodError and return 400', async () => {
    const zodError = new ZodError([
      {
        code: 'invalid_type',
        expected: 'string',
        received: 'number',
        path: ['name'],
        message: 'Expected string, received number',
      } as ZodIssue,
    ]);
    const handler = vi.fn().mockRejectedValue(zodError);
    const wrapped = apiHandler(handler);

    const req = new Request('http://localhost');
    await wrapped(req, { params: Promise.resolve({}) });

    expect(NextResponse.json).toHaveBeenCalledWith(
      {
        success: false,
        message: 'Validation Error',
        errors: zodError.issues,
      },
      { status: 400 }
    );
  });

  it('should handle AppError and return its status code', async () => {
    const appError = new AppError(404, 'Not Found', 'NOT_FOUND');
    const handler = vi.fn().mockRejectedValue(appError);
    const wrapped = apiHandler(handler);

    const req = new Request('http://localhost');
    await wrapped(req, { params: Promise.resolve({}) });

    expect(NextResponse.json).toHaveBeenCalledWith(
      {
        success: false,
        message: 'Not Found',
        code: 'NOT_FOUND',
      },
      { status: 404 }
    );
  });

  it('should handle unknown errors and return 500', async () => {
    const error = new Error('Unknown error');
    const handler = vi.fn().mockRejectedValue(error);
    const wrapped = apiHandler(handler);

    const req = new Request('http://localhost');
    await wrapped(req, { params: Promise.resolve({}) });

    expect(NextResponse.json).toHaveBeenCalledWith(
      {
        success: false,
        message: 'Internal Server Error',
      },
      { status: 500 }
    );
  });
});
