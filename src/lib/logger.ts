import pino from 'pino';

const isDev = process.env.NODE_ENV === 'development';
const isEdge = process.env.NEXT_RUNTIME === 'edge';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport:
    isDev && !isEdge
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
