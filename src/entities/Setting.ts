import { Entity, Property } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';

@Entity()
export class Setting extends BaseEntity {
  @Property({ unique: true })
  key!: string;

  @Property({ type: 'text' })
  value!: string;

  @Property({ nullable: true })
  description?: string;
}
