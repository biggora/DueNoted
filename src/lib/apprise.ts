import { getAppriseConfig, AppriseConfig } from './settings';
import { APP_NAME } from './constants';

export interface AppriseResult {
  success: boolean;
  statusCode?: number;
  responseTime?: number;
  error?: string;
}

/**
 * Send an Apprise notification
 */
export async function sendAppriseNotification(
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'failure' = 'info',
  config?: AppriseConfig | null
): Promise<AppriseResult> {
  const appriseConfig = config ?? (await getAppriseConfig());

  if (!appriseConfig || !appriseConfig.enabled || !appriseConfig.url) {
    return {
      success: false,
      error: 'Apprise not configured',
    };
  }

  const startTime = Date.now();

  try {
    const body = JSON.stringify({
      urls: appriseConfig.urls,
      title: title,
      body: message,
      type: type,
    });

    const response = await fetch(appriseConfig.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body,
      signal: AbortSignal.timeout(10000),
    });

    const responseTime = Date.now() - startTime;

    return {
      success: response.ok,
      statusCode: response.status,
      responseTime,
      error: response.ok ? undefined : `HTTP ${response.status}: ${response.statusText}`,
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    return {
      success: false,
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send a test Apprise notification
 */
export async function sendTestAppriseNotification(
  url?: string,
  urls?: string
): Promise<AppriseResult> {
  const appriseConfig = await getAppriseConfig();

  const targetUrl = url || appriseConfig?.url;
  const targetUrls = urls || appriseConfig?.urls;

  if (!targetUrl) {
    return {
      success: false,
      error: 'No Apprise API URL provided',
    };
  }

  // Use temporary config for test
  const config: AppriseConfig = {
    enabled: true,
    url: targetUrl,
    urls: targetUrls || '',
  };

  return sendAppriseNotification(
    `Test Notification from ${APP_NAME}`,
    'This is a test notification to verify your Apprise configuration.',
    'info',
    config
  );
}
