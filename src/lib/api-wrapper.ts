import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from './errors';
import { logger } from './logger';

export type ApiContext = { params: Promise<any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
type ApiHandler = (req: Request, context: ApiContext) => Promise<Response | NextResponse>;

export function apiHandler(handler: ApiHandler): ApiHandler {
  return async (req: Request, context: ApiContext) => {
    try {
      return await handler(req, context);
    } catch (error: unknown) {
      const url = req.url;
      const method = req.method;

      if (error instanceof ZodError) {
        logger.warn({ msg: 'Validation Error', url, method, errors: error.issues });
        return NextResponse.json(
          {
            success: false,
            message: 'Validation Error',
            errors: error.issues,
          },
          { status: 400 }
        );
      }

      if (error instanceof Error && error.name === 'ValidationError') {
        logger.warn({ msg: 'ORM Validation Error', url, method, error: error.message });
        return NextResponse.json(
          {
            success: false,
            message: error.message,
          },
          { status: 400 }
        );
      }

      if (error instanceof AppError) {
        if (error.statusCode >= 500) {
          logger.error({ msg: 'App Error', url, method, error });
        } else {
          logger.warn({ msg: 'Client Error', url, method, error });
        }

        return NextResponse.json(
          {
            success: false,
            message: error.message,
            code: error.code,
          },
          { status: error.statusCode }
        );
      }

      // Enhanced error logging
      const errorDetails =
        error instanceof Error
          ? {
              ...error,
              name: error.name,
              message: error.message,
              stack: error.stack,
              cause: error.cause,
            }
          : error;

      logger.error({ msg: 'Unhandled API Error', url, method, error: errorDetails });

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
