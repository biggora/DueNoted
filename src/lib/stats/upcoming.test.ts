import { describe, it, expect, vi } from 'vitest';
import type { EntityManager } from '@mikro-orm/core';
import { getUpcomingItems } from './upcoming';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';

function inDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

describe('getUpcomingItems', () => {
  const subscriptions = [
    {
      id: 'sub-1',
      name: 'Netflix',
      amount: 15,
      currency: 'USD',
      billingCycle: 'yearly',
      nextBillingDate: inDays(10),
      category: { id: 'cat-1', name: 'Fun', color: '#FF0000', extra: 'x' },
    },
  ];
  const documents = [
    { id: 'doc-1', name: 'Passport', expiryDate: inDays(3) },
    { id: 'doc-2', name: 'Visa', expiryDate: inDays(90) },
  ];

  function createEm() {
    return {
      find: vi.fn((entity: unknown) =>
        Promise.resolve(entity === SubscriptionEntity ? subscriptions : documents)
      ),
    };
  }

  it('queries only the given user and sorts closest first with urgency', async () => {
    const em = createEm();

    const items = await getUpcomingItems(em as unknown as EntityManager, 'user-1');

    expect(em.find).toHaveBeenCalledWith(
      SubscriptionEntity,
      { user: 'user-1', isActive: true, isArchived: false },
      { populate: ['category'] }
    );
    expect(em.find).toHaveBeenCalledWith(DocumentEntity, { user: 'user-1' });
    expect(items.map((i) => i.id)).toEqual(['doc-1', 'sub-1', 'doc-2']);
    expect(items.map((i) => i.urgency)).toEqual(['danger', 'warning', 'success']);
    expect(items[1]).toMatchObject({
      type: 'subscription',
      amount: 15,
      currency: 'USD',
      billingCycle: 'yearly',
      category: { id: 'cat-1', name: 'Fun', color: '#FF0000' },
    });
    expect(items[1].category).not.toHaveProperty('extra');
  });

  it('applies the limit, defaulting to 5', async () => {
    const em = createEm();

    expect(await getUpcomingItems(em as unknown as EntityManager, 'u', { limit: 1 })).toHaveLength(
      1
    );
    expect(await getUpcomingItems(em as unknown as EntityManager, 'u')).toHaveLength(3);
  });
});
