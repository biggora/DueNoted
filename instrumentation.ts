/**
 * Next.js Instrumentation
 *
 * This file runs once when the Next.js server starts
 * It's used to initialize services that need to run before any requests
 *
 * https://nextjs.org/docs/app/building-your-application/configuring/instrumentation
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Initialize database when server starts
    try {
      const { initializeDatabase } = await import('@/lib/db');
      await initializeDatabase();
      console.log('✓ Database initialized successfully');
    } catch (error) {
      console.error('✗ Database initialization failed:', error);
      // Don't throw - allow app to start for development
      if (process.env.NODE_ENV === 'production') {
        console.error('Database is required in production');
        throw error;
      }
    }
  }
}
