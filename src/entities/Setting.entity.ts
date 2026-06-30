import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';

export class SettingEntity extends BaseEntity {
  key!: string;
  value!: string;
  description?: string;
}

export const SettingSchema = new EntitySchema<SettingEntity>({
  class: SettingEntity,
  tableName: 'setting',
  properties: {
    ...BaseProperties,
    key: { type: 'string', unique: true },
    value: { type: 'text' },
    description: { type: 'string', nullable: true },
  },
});
