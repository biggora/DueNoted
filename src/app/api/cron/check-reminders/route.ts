import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { apiHandler } from '@/lib/api-wrapper';
import { processSubscriptions } from '@/lib/cron/subscriptions';
import { processDocuments } from '@/lib/cron/documents';
import { processReminders } from '@/lib/cron/reminders';
import { CronResult } from '@/lib/cron/types';
import { setSetting } from '@/lib/settings';
import { logger } from '@/lib/logger';

/**
 * @swagger
 * components:
 *   schemas:
 *     CronStreamStats:
 *       type: object
 *       properties:
 *         checked:
 *           type: integer
 *         sent:
 *           type: integer
 *         errors:
 *           type: integer
 *         details:
 *           type: array
 *           items:
 *             type: string
 * /api/cron/check-reminders:
 *   post:
 *     tags:
 *       - Cron
 *       - Reminders
 *     summary: Trigger reminder check
 *     description: Check all reminders and send notifications. Intended for use by cron jobs.
 *     responses:
 *       200:
 *         description: Reminders checked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     subscriptions:
 *                       $ref: '#/components/schemas/CronStreamStats'
 *                     documents:
 *                       $ref: '#/components/schemas/CronStreamStats'
 *                     reminders:
 *                       $ref: '#/components/schemas/CronStreamStats'
 *                     message:
 *                       type: string
 *       500:
 *         description: Internal Server Error
 */
export const POST = apiHandler(async (req) => {
  // Security Check
  const cronSecret = req.headers.get('x-cron-secret');
  if (cronSecret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const em = await getEM();

  // Execute Streams in Parallel
  const [subscriptions, documents, reminders] = await Promise.all([
    processSubscriptions(em.fork()),
    processDocuments(em.fork()),
    processReminders(em.fork()),
  ]);

  const result: CronResult = {
    subscriptions,
    documents,
    reminders,
  };

  // Aggregate message
  const details = [
    `Subs: ${subscriptions.sent}/${subscriptions.checked}`,
    `Docs: ${documents.sent}/${documents.checked}`,
    `Rems: ${reminders.sent}/${reminders.checked}`,
  ].join(', ');

  // Update last run time
  try {
    await setSetting('system_cron_last_run', new Date().toISOString());
  } catch (err) {
    logger.error({ err }, 'Failed to update cron system status');
  }

  return NextResponse.json({
    success: true,
    data: result,
    message: `Cron processed: ${details}`,
  });
});
