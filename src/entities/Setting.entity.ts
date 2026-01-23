import { EntitySchema } from '@mikro-orm/core';
import { BaseEntityEntity, BaseProperties } from './BaseEntity.entity';

export class SettingEntity extends BaseEntityEntity {
  key!: string;
  value!: string;
  description?: string;
}

export const SettingSchema = new EntitySchema<SettingEntity>({
  class: SettingEntity,
  name: 'Setting',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    key: { type: 'string', unique: true },
    value: { type: 'text' },
    description: { type: 'string', nullable: true },
  },
});
