import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { ReminderEntity } from '@/entities/Reminder.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError } from '@/lib/errors';
import { APP_NAME } from '@/lib/constants';

/**
 * @swagger
 * /api/export/json:
 *   get:
 *     tags:
 *       - Export
 *     summary: Export data as JSON
 *     description: Export all user data (subscriptions, documents, categories, reminders) as a JSON file
 *     responses:
 *       200:
 *         description: JSON export file
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async () => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const em = await getEM();

  const [subscriptions, documents, categories, reminders] = await Promise.all([
    em.find(SubscriptionEntity, { user: userId }),
    em.find(DocumentEntity, { user: userId }),
    em.find(CategoryEntity, { user: userId }),
    em.find(ReminderEntity, { user: userId }),
  ]);

  const exportData = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    categories,
    subscriptions,
    documents,
    reminders,
  };

  const jsonString = JSON.stringify(exportData, null, 2);

  // Create a slug from APP_NAME for the filename (lowercase, no spaces)
  const appNameSlug = APP_NAME.toLowerCase().replace(/\s+/g, '-');

  return new NextResponse(jsonString, {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="${appNameSlug}-export-${new Date().toISOString().split('T')[0]}.json"`,
    },
  });
});
