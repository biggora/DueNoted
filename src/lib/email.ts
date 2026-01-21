import nodemailer from 'nodemailer';
import { getSmtpConfig, getEmailConfigSource } from '@/lib/settings';
import { logger } from '@/lib/logger';

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

/**
 * Get email config from environment variables (fallback)
 */
function getEnvEmailConfig(): EmailConfig | null {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !user || !pass) {
    return null;
  }

  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    from: from || user,
  };
}

/**
 * Get email configuration (async - checks database first, then environment)
 */
export async function getEmailConfig(): Promise<EmailConfig | null> {
  // First, try to get config from database
  const dbConfig = await getSmtpConfig();
  if (dbConfig && dbConfig.enabled) {
    return {
      host: dbConfig.host,
      port: dbConfig.port,
      secure: dbConfig.secure,
      user: dbConfig.user,
      pass: dbConfig.pass,
      from: dbConfig.from,
    };
  }

  // Fall back to environment variables
  return getEnvEmailConfig();
}

function createTransporter(config: EmailConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const config = await getEmailConfig();

  if (!config) {
    logger.warn('Email not configured. Skipping email send.');
    return false;
  }

  try {
    const transporter = createTransporter(config);

    await transporter.sendMail({
      from: config.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    return true;
  } catch (error) {
    logger.error({ err: error }, 'Failed to send email');
    return false;
  }
}

/**
 * Check if email is configured (async)
 */
export async function isEmailConfiguredAsync(): Promise<boolean> {
  const config = await getEmailConfig();
  return config !== null;
}

/**
 * Check if email is configured (sync - environment only, for quick checks)
 * This is kept for backward compatibility but prefers the async version
 */
export function isEmailConfigured(): boolean {
  return getEnvEmailConfig() !== null;
}

/**
 * Get the current email configuration source
 */
export { getEmailConfigSource };
