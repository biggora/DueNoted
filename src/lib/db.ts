import 'reflect-metadata';
import { MikroORM, EntityManager } from '@mikro-orm/sqlite';
import config from '../../mikro-orm.config';

let orm: MikroORM | undefined;

const globalForOrm = globalThis as unknown as { orm: MikroORM | undefined };

export async function getORM(): Promise<MikroORM> {
  // In development, use global to preserve across hot reloads
  if (process.env.NODE_ENV !== 'production') {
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
}

export async function getEM(): Promise<EntityManager> {
  const orm = await getORM();
  return orm.em.fork();
}
