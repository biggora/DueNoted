import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { UserEntity } from '@/entities/User.entity';

import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';
import { parse } from 'csv-parse/sync';
import { DEFAULT_CURRENCY } from '@/lib/constants';

/**
 * @swagger
 * /api/import:
 *   post:
 *     tags:
 *       - Import
 *     summary: Import data
 *     description: Import data from JSON or CSV file
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               type:
 *                 type: string
 *                 enum: [json, csv-subscriptions, csv-documents]
 *     responses:
 *       200:
 *         description: Import successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       400:
 *         description: Validation error or invalid file format
 */
export const POST = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const formData = await req.formData();
  const file = formData.get('file') as File;
  const type = formData.get('type') as string; // 'json' | 'csv-subscriptions' | 'csv-documents'

  if (!file) {
    throw new ValidationError('No file uploaded');
  }

  if (!type) {
    throw new ValidationError('No import type specified');
  }

  const text = await file.text();
  const em = await getEM();

  // Begin transaction
  await em.begin();

  try {
    if (type === 'json') {
      try {
        const data = JSON.parse(text);

        // Validate version or basic structure if needed
        if (!data.version && !Array.isArray(data.subscriptions)) {
          throw new ValidationError('Invalid JSON format');
        }

        // Import Categories first (as they are dependencies)
        const categoryMap = new Map<string, CategoryEntity>();

        if (data.categories && Array.isArray(data.categories)) {
          for (const catData of data.categories) {
            // Perform destructuring to remove ID and timestamps

            const {
              id: _id,
              createdAt: _createdAt,
              updatedAt: _updatedAt,
              user: _user,
              ...rest
            } = catData;

            const category = em.create(CategoryEntity, {
              ...rest,
              user: em.getReference(UserEntity, userId),
              createdAt: new Date(),
              updatedAt: new Date(),
            });
            em.persist(category);

            if (catData.id) {
              categoryMap.set(catData.id, category);
            }
          }
        }

        await em.flush(); // Flush to get IDs for categories

        if (data.subscriptions && Array.isArray(data.subscriptions)) {
          for (const subData of data.subscriptions) {
            let category = null;
            if (subData.category && categoryMap.has(subData.category)) {
              category = categoryMap.get(subData.category);
            }

            const {
              id: _id,
              createdAt: _createdAt,
              updatedAt: _updatedAt,
              user: _user,
              category: _category,
              ...rest
            } = subData;

            const subscription = em.create(SubscriptionEntity, {
              ...rest,
              category: category || undefined,
              user: em.getReference(UserEntity, userId),
              createdAt: new Date(),
              updatedAt: new Date(),
            });
            em.persist(subscription);
          }
        }

        if (data.documents && Array.isArray(data.documents)) {
          for (const docData of data.documents) {
            const {
              id: _id,
              createdAt: _createdAt,
              updatedAt: _updatedAt,
              user: _user,
              ...rest
            } = docData;

            const document = em.create(DocumentEntity, {
              ...rest,
              user: em.getReference(UserEntity, userId),
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
            em.persist(document);
          }
        }
      } catch (e) {
        throw new ValidationError('Failed to parse JSON: ' + (e as Error).message);
      }
    } else if (type === 'csv-subscriptions') {
      const records = parse(text, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, string>[];

      for (const record of records) {
        const subscription = em.create(SubscriptionEntity, {
          name: record['Name'],
          amount: parseFloat(record['Amount']) || 0,
          currency: record['Currency'] || DEFAULT_CURRENCY,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          billingCycle: (record['Billing Cycle']?.toLowerCase() || 'monthly') as any,
          startDate: new Date(record['Start Date']),
          nextBillingDate: new Date(record['Next Billing Date']),
          url: record['URL'],
          notes: record['Notes'],
          isActive: record['Active'] === 'true',
          user: em.getReference(UserEntity, userId),
          isArchived: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        if (record['Category']) {
          const catName = record['Category'];
          let category = await em.findOne(CategoryEntity, {
            $or: [
              { name: catName, user: userId },
              { name: catName, isSystem: true },
            ],
          });

          if (!category) {
            category = em.create(CategoryEntity, {
              name: catName,
              user: em.getReference(UserEntity, userId),
              color: '#808080',
              isSystem: false,
              sortOrder: 0,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
            em.persist(category);
          }
          subscription.category = category;
        }

        em.persist(subscription);
      }
    } else if (type === 'csv-documents') {
      const records = parse(text, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, string>[];

      for (const record of records) {
        const document = em.create(DocumentEntity, {
          name: record['Name'],
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          type: (record['Type']?.toLowerCase() || 'custom') as any,
          documentNumber: record['Number'],
          issueDate: record['Issue Date'] ? new Date(record['Issue Date']) : null,
          expiryDate: new Date(record['Expiry Date']),
          issuingAuthority: record['Issuing Authority'],
          notes: record['Notes'],
          user: em.getReference(UserEntity, userId),
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        em.persist(document);
      }
    } else {
      throw new ValidationError('Unsupported import type');
    }

    await em.commit();
    return NextResponse.json({ success: true, message: 'Import successful' });
  } catch (error) {
    await em.rollback();
    throw error;
  }
});
