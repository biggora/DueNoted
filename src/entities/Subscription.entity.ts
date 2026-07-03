import { EntitySchema } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import { UserEntity } from './User.entity';
import { CategoryEntity } from './Category.entity';
import type { SubscriptionReminderRepeat } from '@/config';

/**
 * Subscription entity for tracking recurring payments
 */
export class SubscriptionEntity extends BaseEntity {
  /** Whether the subscription is currently active */
  isActive: boolean = true;

  /** Owner of the subscription */
  user!: UserEntity;

  /** Optional category for organizing subscriptions */
  category?: CategoryEntity;

  /** Name of the subscription service (e.g., 'Netflix', 'Spotify') */
  name!: string;

  /** Optional description or notes about the subscription */
  description?: string;

  /** Billing amount per cycle */
  amount!: number;

  /** Whether the billing amount is currently unknown */
  amountUnknown?: boolean = false;

  /** Currency code (e.g., 'USD', 'EUR') */
  currency!: string;

  /** How often the subscription renews */
  billingCycle!: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly';

  /** When the subscription first started */
  startDate!: Date;

  /** When the next billing date is scheduled */
  nextBillingDate!: Date;

  /** Whether the subscription has been archived */
  isArchived: boolean = false;

  /** When the subscription was archived (if applicable) */
  archivedAt?: Date;

  /** URL to the subscription management page */
  url?: string;

  /** Additional notes about the subscription */
  notes?: string;

  /** Reminder days before billing (1-10) - null means no reminder */
  reminderLeadTime?: number;

  /** Reminder repeat frequency (none, once_daily, twice_daily) */
  reminderRepeat?: SubscriptionReminderRepeat;

  /** When the last reminder was successfully sent for the current cycle */
  lastReminderSentAt?: Date;
}

export const SubscriptionSchema = new EntitySchema<SubscriptionEntity>({
  class: SubscriptionEntity,
  tableName: 'subscription',
  indexes: [{ properties: ['user', 'nextBillingDate'] }],
  properties: {
    ...BaseProperties,
    isActive: { type: 'boolean', default: true },
    user: { kind: 'm:1', entity: () => UserEntity },
    category: { kind: 'm:1', entity: () => CategoryEntity, nullable: true },
    name: { type: 'string' },
    description: { type: 'string', nullable: true },
    amount: { type: 'double' },
    amountUnknown: { type: 'boolean', default: false },
    currency: { type: 'string' },
    billingCycle: { type: 'string' },
    startDate: { type: 'datetime' },
    nextBillingDate: { type: 'datetime' },
    isArchived: { type: 'boolean', default: false },
    archivedAt: { type: 'datetime', nullable: true },
    url: { type: 'string', nullable: true },
    notes: { type: 'string', nullable: true },
    reminderLeadTime: { type: 'number', nullable: true },
    reminderRepeat: { type: 'string', nullable: true },
    lastReminderSentAt: { type: 'datetime', nullable: true },
  },
});
