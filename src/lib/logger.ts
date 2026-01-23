import pino from 'pino';
import { isDev, isEdge } from '@/lib/env';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport:
    isDev() && !isEdge()
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  base: {
    env: process.env.NODE_ENV,
  },
});
