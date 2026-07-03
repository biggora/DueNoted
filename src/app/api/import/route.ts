import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';
import { CategoryEntity } from '@/entities/Category.entity';
import { UserEntity } from '@/entities/User.entity';

import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';
import {
  createSubscriptionSchema,
  createDocumentSchema,
  createCategorySchema,
} from '@/lib/validation';
import { calculateNextBillingDate } from '@/lib/billing';
import { parse } from 'csv-parse/sync';
import { DEFAULT_CURRENCY } from '@/lib/constants';

type ImportSummary = { imported: number; skipped: number };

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
 *                 imported:
 *                   type: integer
 *                 skipped:
 *                   type: integer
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

  const summary: ImportSummary = { imported: 0, skipped: 0 };

  // Begin transaction
  await em.begin();

  try {
    if (type === 'json') {
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new ValidationError('Failed to parse JSON: ' + (e as Error).message);
      }

      const parsed = data as {
        version?: string;
        categories?: unknown[];
        subscriptions?: unknown[];
        documents?: unknown[];
      };

      // Validate version or basic structure if needed
      if (!parsed.version && !Array.isArray(parsed.subscriptions)) {
        throw new ValidationError('Invalid JSON format');
      }

      // Import Categories first (as they are dependencies)
      const categoryMap = new Map<string, CategoryEntity>();

      if (Array.isArray(parsed.categories)) {
        for (const catData of parsed.categories) {
          const result = createCategorySchema.safeParse(catData);
          if (!result.success) {
            summary.skipped += 1;
            continue;
          }

          const category = em.create(CategoryEntity, {
            ...result.data,
            isSystem: false,
            sortOrder: 0,
            user: em.getReference(UserEntity, userId),
            createdAt: new Date(),
            updatedAt: new Date(),
          } as unknown as CategoryEntity);
          em.persist(category);
          summary.imported += 1;

          const originalId = (catData as { id?: string }).id;
          if (originalId) {
            categoryMap.set(originalId, category);
          }
        }
      }

      await em.flush(); // Flush to get IDs for categories

      if (Array.isArray(parsed.subscriptions)) {
        for (const subData of parsed.subscriptions) {
          const result = createSubscriptionSchema.safeParse(subData);
          if (!result.success) {
            summary.skipped += 1;
            continue;
          }

          const originalCategory = (subData as { category?: string }).category;
          const category =
            originalCategory && categoryMap.has(originalCategory)
              ? categoryMap.get(originalCategory)
              : undefined;

          const { categoryId: _categoryId, ...rest } = result.data;
          const startDate = rest.startDate ?? rest.nextBillingDate!;
          const nextBillingDate =
            rest.nextBillingDate ?? calculateNextBillingDate(startDate, rest.billingCycle);

          const subscription = em.create(SubscriptionEntity, {
            ...rest,
            amount: typeof rest.amount === 'number' ? rest.amount : 0,
            amountUnknown: rest.amount === null || rest.amountUnknown === true,
            startDate,
            nextBillingDate,
            category: category || undefined,
            user: em.getReference(UserEntity, userId),
            isArchived: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          } as unknown as SubscriptionEntity);
          em.persist(subscription);
          summary.imported += 1;
        }
      }

      if (Array.isArray(parsed.documents)) {
        for (const docData of parsed.documents) {
          const result = createDocumentSchema.safeParse(docData);
          if (!result.success) {
            summary.skipped += 1;
            continue;
          }

          const document = em.create(DocumentEntity, {
            ...result.data,
            user: em.getReference(UserEntity, userId),
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          } as unknown as DocumentEntity);
          em.persist(document);
          summary.imported += 1;
        }
      }
    } else if (type === 'csv-subscriptions') {
      const records = parse(text, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, string>[];

      for (const record of records) {
        const rawAmount = record['Amount'];
        const parsedAmount = rawAmount ? parseFloat(rawAmount) : NaN;
        const hasAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;

        const result = createSubscriptionSchema.safeParse({
          name: record['Name'],
          amount: hasAmount ? parsedAmount : null,
          amountUnknown: !hasAmount,
          currency: record['Currency'] || DEFAULT_CURRENCY,
          billingCycle: record['Billing Cycle']?.toLowerCase() || 'monthly',
          startDate: record['Start Date'] || undefined,
          nextBillingDate: record['Next Billing Date'] || undefined,
          url: record['URL'] || undefined,
          notes: record['Notes'] || undefined,
          isActive: record['Active'] === 'true',
        });

        if (!result.success) {
          summary.skipped += 1;
          continue;
        }

        const { categoryId: _categoryId, ...rest } = result.data;
        const startDate = rest.startDate ?? rest.nextBillingDate!;
        const nextBillingDate =
          rest.nextBillingDate ?? calculateNextBillingDate(startDate, rest.billingCycle);

        const subscription = em.create(SubscriptionEntity, {
          ...rest,
          amount: typeof rest.amount === 'number' ? rest.amount : 0,
          amountUnknown: rest.amount === null || rest.amountUnknown === true,
          startDate,
          nextBillingDate,
          user: em.getReference(UserEntity, userId),
          isArchived: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as unknown as SubscriptionEntity);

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
        summary.imported += 1;
      }
    } else if (type === 'csv-documents') {
      const records = parse(text, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, string>[];

      for (const record of records) {
        const result = createDocumentSchema.safeParse({
          name: record['Name'],
          type: record['Type']?.toLowerCase() || 'custom',
          documentNumber: record['Number'] || undefined,
          issueDate: record['Issue Date'] || undefined,
          expiryDate: record['Expiry Date'] || undefined,
          issuingAuthority: record['Issuing Authority'] || undefined,
          notes: record['Notes'] || undefined,
        });

        if (!result.success) {
          summary.skipped += 1;
          continue;
        }

        const document = em.create(DocumentEntity, {
          ...result.data,
          user: em.getReference(UserEntity, userId),
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as unknown as DocumentEntity);
        em.persist(document);
        summary.imported += 1;
      }
    } else {
      throw new ValidationError('Unsupported import type');
    }

    await em.commit();
    return NextResponse.json({
      success: true,
      message: 'Import successful',
      imported: summary.imported,
      skipped: summary.skipped,
    });
  } catch (error) {
    await em.rollback();
    throw error;
  }
});
