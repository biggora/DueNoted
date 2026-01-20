import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from './errors';

export type ApiContext = { params: Promise<any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
type ApiHandler = (req: Request, context: ApiContext) => Promise<Response | NextResponse>;

export function apiHandler(handler: ApiHandler): ApiHandler {
  return async (req: Request, context: ApiContext) => {
    try {
      return await handler(req, context);
    } catch (error: unknown) {
      console.error('API Error:', error);

      if (error instanceof ZodError) {
        return NextResponse.json(
          {
            success: false,
            message: 'Validation Error',
            errors: error.issues,
          },
          { status: 400 }
        );
      }

      if (error instanceof AppError) {
        return NextResponse.json(
          {
            success: false,
            message: error.message,
            code: error.code,
          },
          { status: error.statusCode }
        );
      }

      return NextResponse.json(
        {
          success: false,
          message: 'Internal Server Error',
        },
        { status: 500 }
      );
    }
  };
}
