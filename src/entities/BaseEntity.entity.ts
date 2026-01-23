import { EntitySchema, OptionalProps } from '@mikro-orm/core';
import { v4 } from 'uuid';

export abstract class BaseEntityEntity {
  [OptionalProps]?: 'id' | 'createdAt' | 'updatedAt';
  id: string = v4();
  createdAt: Date = new Date();
  updatedAt: Date = new Date();
}

export const BaseProperties = {
  id: { type: 'uuid', primary: true },
  createdAt: { type: 'datetime' },
  updatedAt: { type: 'datetime', onUpdate: () => new Date() },
} as const;

export const BaseEntitySchema = new EntitySchema<BaseEntityEntity>({
  name: 'BaseEntity',
  abstract: true,
  class: BaseEntityEntity,
  properties: BaseProperties,
});
