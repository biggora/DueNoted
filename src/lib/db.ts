import 'reflect-metadata';
import { MikroORM, EntityManager } from '@mikro-orm/sqlite';
import config from '../../mikro-orm.config';
import { isProd } from '@/lib/env';
import { logger } from '@/lib/logger';

let orm: MikroORM | undefined;

const globalForOrm = globalThis as unknown as { orm: MikroORM | undefined };

export async function getORM(): Promise<MikroORM> {
  try {
    // In development, use global to preserve across hot reloads
    if (!isProd()) {
      if (!globalForOrm.orm) {
        globalForOrm.orm = await MikroORM.init(config);
      }
      return globalForOrm.orm;
    }

    // In production, create a singleton instance
    if (!orm) {
      orm = await MikroORM.init(config);
    }
    return orm;
  } catch (e) {
    logger.error(e);
    return orm!;
  }
}

export async function getEM(): Promise<EntityManager> {
  const orm = await getORM();
  return orm.em.fork();
}
