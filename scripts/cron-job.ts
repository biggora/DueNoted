import 'dotenv/config';
import { getEM } from '@/lib/db';
import { processSubscriptions } from '@/lib/cron/subscriptions';
import { processDocuments } from '@/lib/cron/documents';
import { processReminders } from '@/lib/cron/reminders';
import { logger } from '@/lib/logger';

async function runCronJob() {
  logger.info('Starting Cron Job...');

  // Initialize DB
  const em = await getEM();

  logger.info('Running background job...');
  try {
    // Create a system cron for the job to ensure fresh context if needed,
    // but MikroORM EM might need forking.

    const fork = em.fork();

    const [subscriptions, documents, reminders] = await Promise.all([
      processSubscriptions(fork),
      processDocuments(fork),
      processReminders(fork),
    ]);

    logger.info({
      msg: 'Background job completed',
      stats: {
        subscriptions: `${subscriptions.sent}/${subscriptions.checked}`,
        documents: `${documents.sent}/${documents.checked}`,
        reminders: `${reminders.sent}/${reminders.checked}`,
      },
    });
  } catch (error) {
    logger.error({ err: error }, 'Error running background jobs');
  }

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

runCronJob().catch((err) => {
  logger.fatal({ err }, 'Failed to start Cron Job');
  process.exit(1);
});
