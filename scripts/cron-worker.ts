import 'dotenv/config'; // Load env vars
import cron from 'node-cron';
import { getEM } from '@/lib/db';
import { processSubscriptions } from '@/lib/cron/subscriptions';
import { processDocuments } from '@/lib/cron/documents';
import { processReminders } from '@/lib/cron/reminders';
import { logger } from '@/lib/logger';

async function runCronJobs() {
  logger.info('Starting Cron Worker...');

  // Initialize DB
  const em = await getEM();

  // Schedule tasks
  // Run every 10 minutes: '*/10 * * * *'
  // Or every hour: '0 * * * *'
  // For dev/demo, maybe every minute? Let's go with every 10 minutes as a reasonable default.
  // The user can change this.

  const SCHEDULE = process.env.CRON_SCHEDULE || '*/10 * * * *';

  logger.info(`Scheduling background jobs with schedule: ${SCHEDULE}`);

  cron.schedule(SCHEDULE, async () => {
    logger.info('Running background jobs...');
    try {
      // Create a fork for the job to ensure fresh context if needed,
      // but MikroORM EM might need forking.
      // process functions take 'em'. We should probably fork the EM for each run
      // or use the global one if it handles context correctly (RequestContext).
      // Ideally, we create a fresh fork for each run to avoid identity map pollution.

      const fork = em.fork();

      const [subscriptions, documents, reminders] = await Promise.all([
        processSubscriptions(fork),
        processDocuments(fork),
        processReminders(fork),
      ]);

      logger.info({
        msg: 'Background jobs completed',
        stats: {
          subscriptions: `${subscriptions.sent}/${subscriptions.checked}`,
          documents: `${documents.sent}/${documents.checked}`,
          reminders: `${reminders.sent}/${reminders.checked}`,
        },
      });
    } catch (error) {
      logger.error({ err: error }, 'Error running background jobs');
    }
  });

  // Keep the process alive
  logger.info('Cron Worker is running. Press Ctrl+C to exit.');

  // Handle a graceful shutdown
  const shutdown = async () => {
    logger.info('Shutting down Cron Worker...');
    // Close DB connection if needed
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

runCronJobs().catch((err) => {
  logger.fatal({ err }, 'Failed to start Cron Worker');
  process.exit(1);
});
