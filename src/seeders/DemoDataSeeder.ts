import { Seeder } from '@mikro-orm/seeder';
import { EntityManager } from '@mikro-orm/sqlite';
import { Document } from '@/entities/Document';
import { Subscription } from '@/entities/Subscription';
import { User } from '@/entities/User';
import { Notification, NotificationType } from '@/entities/Notification';
import { RequiredEntityData } from '@mikro-orm/core';
import { DocumentTypes } from '@/config';
import { logger } from '@/lib/logger';

export class DemoDataSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    // 1. Get the admin user to attach data to
    const user = await em.findOne(User, { email: 'admin@example.com' });

    if (!user) {
      logger.warn('Admin user not found. Please run the main DatabaseSeeder first.');
      return;
    }
    const documentsKeys = Object.keys(DocumentTypes);
    for (let i = 1; i <= 10; i++) {
      const type = documentsKeys[(i - 1) % documentsKeys.length];
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + i); // Expiring in i years

      em.create(Document, {
        user,
        name: `Demo Document ${i}`,
        type: DocumentTypes[type as keyof typeof DocumentTypes],
        documentNumber: `DOC-${1000 + i}`,
        issueDate: new Date(),
        expiryDate,
        issuingAuthority: `Authority ${i}`,
        notes: `This is a demo document #${i}`,
      } as RequiredEntityData<Document>);
    }

    // 3. Create 10 Subscriptions
    const cycles = ['monthly', 'yearly'] as const;
    const currencies = ['USD', 'EUR'] as const;

    for (let i = 1; i <= 10; i++) {
      const billingCycle = cycles[(i - 1) % cycles.length];
      const currency = currencies[(i - 1) % currencies.length];
      const startDate = new Date();
      const nextBillingDate = new Date();
      nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);

      em.create(Subscription, {
        user,
        name: `Demo Subscription ${i}`,
        amount: 9.99 * i,
        currency,
        billingCycle,
        startDate,
        nextBillingDate,
        isActive: true,
        isArchived: false,
        description: `Description for subscription ${i}`,
        url: `https://example.com/subscription-${i}`,
      } as RequiredEntityData<Subscription>);
    }

    // 4. Create 5 Notifications
    const notificationTypes = [
      NotificationType.INFO,
      NotificationType.WARNING,
      NotificationType.DANGER,
    ];

    for (let i = 1; i <= 5; i++) {
      const type = notificationTypes[(i - 1) % notificationTypes.length];

      em.create(Notification, {
        user,
        title: `Demo Notification ${i}`,
        message: `This is a demo notification message #${i} with type ${type}.`,
        type,
        isRead: i % 2 === 0, // Alternate read status
      } as RequiredEntityData<Notification>);
    }
  }
}
