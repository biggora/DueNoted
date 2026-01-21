import { Entity, Property } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';

@Entity()
export class Setting extends BaseEntity {
  @Property({ type: 'string', unique: true })
  key!: string;

  @Property({ type: 'text' })
  value!: string;

  @Property({ type: 'string', nullable: true })
  description?: string;
}
