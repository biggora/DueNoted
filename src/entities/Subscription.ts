import { Entity, Property, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';
import type { Category } from './Category';

@Entity()
export class Subscription extends BaseEntity {
  @ManyToOne('User')
  user!: User;

  @ManyToOne('Category', { nullable: true })
  category?: Category;

  @Property()
  name!: string;

  @Property({ nullable: true })
  description?: string;

  @Property({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Property()
  currency!: string;

  @Property()
  billingCycle!: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

  @Property()
  startDate!: Date;

  @Property()
  nextBillingDate!: Date; // Should be calculated but stored

  @Property()
  isActive: boolean = true;

  @Property()
  isArchived: boolean = false;

  @Property({ nullable: true })
  archivedAt?: Date;

  @Property({ nullable: true })
  url?: string;

  @Property({ nullable: true })
  notes?: string;
}
