/**
 * Client-side logger
 *
 * Provides structured logging for client-side code using console methods.
 * In development, logs to console with styled output.
 * In production, logs to console with minimal output.
 *
 * For sending logs to server, consider integrating with a logging service.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogOptions {
  context?: string;
  [key: string]: unknown;
}

const isDev = process.env.NODE_ENV === 'development';

const styles = {
  debug: 'color: #6b7280; font-weight: normal;',
  info: 'color: #3b82f6; font-weight: normal;',
  warn: 'color: #f59e0b; font-weight: normal;',
  error: 'color: #ef4444; font-weight: bold;',
};

function formatMessage(level: LogLevel, message: string, options?: LogOptions): string {
  const context = options?.context ? `[${options.context}] ` : '';
  return `${context}${message}`;
}

function log(level: LogLevel, message: string, options?: LogOptions, ...args: unknown[]): void {
  const formattedMessage = formatMessage(level, message, options);

  if (isDev) {
    // Development: styled output
    const style = styles[level];
    const prefix = `%c[${level.toUpperCase()}]`;
    console[level === 'debug' ? 'log' : level](
      prefix,
      style,
      formattedMessage,
      options || '',
      ...args
    );
  } else {
    // Production: minimal output
    console[level](formattedMessage, options || '', ...args);
  }
}

export const clientLogger = {
  debug: (message: string, options?: LogOptions, ...args: unknown[]) => {
    log('debug', message, options, ...args);
  },
  info: (message: string, options?: LogOptions, ...args: unknown[]) => {
    log('info', message, options, ...args);
  },
  warn: (message: string, options?: LogOptions, ...args: unknown[]) => {
    log('warn', message, options, ...args);
  },
  error: (message: string, options?: LogOptions, ...args: unknown[]) => {
    log('error', message, options, ...args);
  },
};
