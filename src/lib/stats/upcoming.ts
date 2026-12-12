import type { EntityManager } from '@mikro-orm/core';
import { differenceInDays } from 'date-fns';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';
import { UrgencyRules } from '@/lib/urgency';

export interface UpcomingEvent {
  id: string;
  type: 'subscription' | 'document';
  name: string;
  targetDate: Date;
  daysUntil: number;
  urgency: 'danger' | 'warning' | 'success';
  amount?: number;
  currency?: string;
  category?: {
    id: string;
    name: string;
    color: string;
  };
  billingCycle?: string;
}

function toUrgency(level: string): UpcomingEvent['urgency'] {
  if (level === 'expired' || level === 'urgent') return 'danger';
  if (level === 'warning') return 'warning';
  return 'success';
}

/**
 * Upcoming subscription billings and document expiries for a user,
 * sorted by days until the event (closest first) and capped at `limit`.
 */
export async function getUpcomingItems(
  em: EntityManager,
  userId: string,
  { limit = 5 }: { limit?: number } = {}
): Promise<UpcomingEvent[]> {
  // Get all active, non-archived subscriptions for the user
  const subscriptions = await em.find(
    SubscriptionEntity,
    { user: userId, isActive: true, isArchived: false },
    { populate: ['category'] }
  );

  // Get all documents for the user
  const documents = await em.find(DocumentEntity, { user: userId });

  const upcomingEvents: UpcomingEvent[] = [];

  subscriptions.forEach((sub) => {
    const daysUntil = differenceInDays(sub.nextBillingDate, new Date());

    upcomingEvents.push({
      id: sub.id,
      type: 'subscription',
      name: sub.name,
      targetDate: sub.nextBillingDate,
      daysUntil,
      urgency: toUrgency(UrgencyRules.subscription(daysUntil, sub.billingCycle)),
      amount: sub.amount,
      currency: sub.currency,
      category: sub.category
        ? {
            id: sub.category.id,
            name: sub.category.name,
            color: sub.category.color,
          }
        : undefined,
      billingCycle: sub.billingCycle,
    });
  });

  documents.forEach((doc) => {
    const daysUntil = differenceInDays(doc.expiryDate, new Date());

    upcomingEvents.push({
      id: doc.id,
      type: 'document',
      name: doc.name,
      targetDate: doc.expiryDate,
      daysUntil,
      urgency: toUrgency(UrgencyRules.document(daysUntil)),
    });
  });

  upcomingEvents.sort((a, b) => a.daysUntil - b.daysUntil);

  return upcomingEvents.slice(0, limit);
}
