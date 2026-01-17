import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { checkAndSendReminders } from '@/lib/reminder-checker';
import { apiHandler } from '@/lib/api-wrapper';

/**
 * POST /api/cron/check-reminders
 * Check all reminders and send notifications
 * This endpoint should be called by a cron job (e.g., daily at 09:00)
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
