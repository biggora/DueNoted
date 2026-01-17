import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { checkAndSendReminders } from '@/lib/reminder-checker';
import { apiHandler } from '@/lib/api-wrapper';

/**
 * @swagger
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
 *                     checked:
 *                       type: integer
 *                     sent:
 *                       type: integer
 *                     emailsSent:
 *                       type: integer
 *                     webhooksSent:
 *                       type: integer
 *                     errors:
 *                       type: array
 *                       items:
 *                         type: any
 *                     message:
 *                       type: string
 *       500:
 *         description: Internal Server Error
 */
export const POST = apiHandler(async () => {
  const em = await getEM();

  const result = await checkAndSendReminders(em);

  return NextResponse.json({
    success: true,
    data: {
      checked: result.checked,
      sent: result.sent,
      errors: result.errors,
      emailsSent: result.emailsSent,
      webhooksSent: result.webhooksSent,
      message: `Checked ${result.checked} reminders, sent ${result.sent} notifications (Emails: ${result.emailsSent}, Webhooks: ${result.webhooksSent})`,
    },
  });
});
