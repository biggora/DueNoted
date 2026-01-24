import { Seeder } from '@mikro-orm/seeder';
import { EntityManager } from '@mikro-orm/sqlite';
import { DocumentEntity } from '@/entities/Document.entity';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { UserEntity, UserRole } from '@/entities/User.entity';
import { NotificationEntity, NotificationType } from '@/entities/Notification.entity';
import { RequiredEntityData } from '@mikro-orm/core';
import { DocumentTypes } from '@/config';
import { UserThemes } from '@/config';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/lib/constants';
import * as bcrypt from 'bcrypt';
import { logger } from '@/lib/logger';

/**
 * Demo Data Seeder
 *
 * Creates an admin user and sample data for testing/development.
 * Run with: npm run db:seed:demo
 */
export class DemoDataSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    // 1. Create admin user
    const adminEmail = 'admin@example.com';
    let user = await em.findOne(UserEntity, { email: adminEmail });

    if (!user) {
      const passwordHash = await bcrypt.hash('admin123', 12);
      user = em.create(UserEntity, {
        email: adminEmail,
        passwordHash,
        name: 'Admin',
        role: UserRole.ADMIN,
        locale: DEFAULT_LOCALE,
        theme: UserThemes.SYSTEM,
        currency: DEFAULT_CURRENCY,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as RequiredEntityData<UserEntity>);
      logger.info('Created admin user: admin@example.com / admin123');
    }

    // 2. Create 10 Demo Documents
    const documentsKeys = Object.keys(DocumentTypes);
    for (let i = 1; i <= 10; i++) {
      const type = documentsKeys[(i - 1) % documentsKeys.length];
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + i); // Expiring in i years

      em.create(DocumentEntity, {
        user,
        name: `Demo Document ${i}`,
        type: DocumentTypes[type as keyof typeof DocumentTypes],
        documentNumber: `DOC-${1000 + i}`,
        issueDate: new Date(),
        expiryDate,
        issuingAuthority: `Authority ${i}`,
        notes: `This is a demo document #${i}`,
      } as RequiredEntityData<DocumentEntity>);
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

      em.create(SubscriptionEntity, {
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
      } as RequiredEntityData<SubscriptionEntity>);
    }

    // 4. Create 5 Notifications
    const notificationTypes = [
      NotificationType.INFO,
      NotificationType.WARNING,
      NotificationType.DANGER,
    ];

    for (let i = 1; i <= 5; i++) {
      const type = notificationTypes[(i - 1) % notificationTypes.length];

      em.create(NotificationEntity, {
        user,
        title: `Demo Notification ${i}`,
        message: `This is a demo notification message #${i} with type ${type}.`,
        type,
        isRead: i % 2 === 0, // Alternate read status
      } as RequiredEntityData<NotificationEntity>);
    }

    logger.info('Demo data created successfully');
  }
}
