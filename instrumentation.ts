/**
 * Next.js Instrumentation
 *
 * This file runs once when the Next.js server starts
 * It's used to initialize services that need to run before any requests
 *
 * https://nextjs.org/docs/app/building-your-application/configuring/instrumentation
 */

import { logger } from '@/lib/logger';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Initialize database when server starts
    try {
      const { initializeDatabase } = await import('@/lib/db');
      await initializeDatabase();
      logger.info('Database initialized successfully');
    } catch (error) {
      logger.error({ error }, 'Database initialization failed');
      // Don't throw - allow app to start for development
      if (process.env.NODE_ENV === 'production') {
        logger.error('Database is required in production');
        throw error;
      }
    }
  }
}
