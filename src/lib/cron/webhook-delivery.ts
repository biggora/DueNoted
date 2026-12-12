import { logger } from '@/lib/logger';
import { sendWebhook, type WebhookDispatchConfig, type WebhookPayload } from '@/lib/webhook';

/**
 * Send a payload to every target one after another. Failures are logged by
 * target name only: webhook URLs often embed a secret token.
 */
export async function sendToWebhookTargets(
  targets: WebhookDispatchConfig[],
  payload: WebhookPayload,
  logContext: Record<string, unknown>
): Promise<{ attempted: number; failed: number }> {
  let failed = 0;

  for (const target of targets) {
    const result = await sendWebhook(payload, target);
    if (!result.success) {
      failed++;
      logger.error(
        { ...logContext, target: target.name, err: result.error },
        'Failed to send webhook'
      );
    }
  }

  return { attempted: targets.length, failed };
}
