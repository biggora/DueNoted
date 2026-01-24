import { EntitySchema, Collection } from '@mikro-orm/core';
import { BaseEntity, BaseProperties } from './BaseEntity.entity';
import type { UserEntity } from './User.entity';
import type { SubscriptionEntity } from './Subscription.entity';

export class CategoryEntity extends BaseEntity {
  name!: string;
  color!: string;
  icon?: string | undefined;
  isSystem!: boolean;
  sortOrder: number = 0;
  user?: UserEntity;
  subscriptions = new Collection<SubscriptionEntity>(this);
}

export const CategorySchema = new EntitySchema<CategoryEntity>({
  class: CategoryEntity,
  tableName: 'category',
  name: 'CategoryEntity',
  extends: 'BaseEntity',
  properties: {
    ...BaseProperties,
    name: { type: 'string' },
    color: { type: 'string' },
    icon: { type: 'string', nullable: true },
    isSystem: { type: 'boolean' },
    sortOrder: { type: 'number', default: 0 },
    user: { kind: 'm:1', entity: 'UserEntity', nullable: true },
    subscriptions: { kind: '1:m', entity: 'SubscriptionEntity', mappedBy: 'category' },
  },
});
