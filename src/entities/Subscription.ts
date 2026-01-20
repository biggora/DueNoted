import { Entity, Property, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from './BaseEntity';
import type { User } from './User';
import type { Category } from './Category';
import type { SubscriptionReminderRepeat } from '@/config';

/**
 * Subscription entity for tracking recurring payments
 */
@Entity()
export class Subscription extends BaseEntity {
  /** Whether the subscription is currently active */
  @Property()
  isActive: boolean = true;

  /** Owner of the subscription */
  @ManyToOne('User')
  user!: User;

  /** Optional category for organizing subscriptions */
  @ManyToOne('Category', { nullable: true })
  category?: Category;

  /** Name of the subscription service (e.g., 'Netflix', 'Spotify') */
  @Property()
  name!: string;

  /** Optional description or notes about the subscription */
  @Property({ nullable: true })
  description?: string;

  /** Billing amount per cycle */
  @Property({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  /** Currency code (e.g., 'USD', 'EUR') */
  @Property()
  currency!: string;

  /** How often the subscription renews */
  @Property()
  billingCycle!: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

  /** When the subscription first started */
  @Property()
  startDate!: Date;

  /** When the next billing date is scheduled */
  @Property()
  nextBillingDate!: Date;

  /** Whether the subscription has been archived */
  @Property()
  isArchived: boolean = false;

  /** When the subscription was archived (if applicable) */
  @Property({ nullable: true })
  archivedAt?: Date;

  /** URL to the subscription management page */
  @Property({ nullable: true })
  url?: string;

  /** Additional notes about the subscription */
  @Property({ nullable: true })
  notes?: string;

  /** Reminder days before billing (1-10) - null means no reminder */
  @Property({ nullable: true })
  reminderLeadTime?: number;

  /** Reminder repeat frequency (none, once_daily, twice_daily) */
  @Property({ nullable: true })
  reminderRepeat?: SubscriptionReminderRepeat;

  /** When the last reminder was successfully sent for the current cycle */
  @Property({ nullable: true })
  lastReminderSentAt?: Date;
}
