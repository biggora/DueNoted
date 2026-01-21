import { Entity, Property, ManyToOne, OneToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';
import type { Subscription } from './Subscription';

@Entity()
export class Category extends BaseEntity {
  @Property({ type: 'string' })
  name!: string;

  @Property({ type: 'string' })
  color!: string;

  @Property({ type: 'string', nullable: true })
  icon?: string | undefined;

  @Property({ type: 'boolean' })
  isSystem!: boolean;

  @Property({ type: 'number', default: 0 })
  sortOrder: number = 0;

  @ManyToOne('User', { nullable: true })
  user?: User;

  @OneToMany('Subscription', 'category')
  subscriptions = new Collection<Subscription>(this);
}
