import { Entity, Property, ManyToOne, OneToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';
import type { Subscription } from './Subscription';

@Entity()
export class Category extends BaseEntity {
  @Property()
  name!: string;

  @Property()
  color!: string;

  @Property({ nullable: true })
  icon?: string | undefined;

  @Property()
  isSystem!: boolean;

  @Property({ default: 0 })
  sortOrder: number = 0;

  @ManyToOne('User', { nullable: true })
  user?: User;

  @OneToMany('Subscription', 'category')
  subscriptions = new Collection<Subscription>(this);
}
