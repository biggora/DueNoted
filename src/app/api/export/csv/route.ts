import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';
import { SubscriptionEntity } from '@/entities/Subscription.entity';
import { DocumentEntity } from '@/entities/Document.entity';
import { apiHandler } from '@/lib/api-wrapper';
import { headers } from 'next/headers';
import { AuthError, ValidationError } from '@/lib/errors';
import { format, isValid } from 'date-fns';

function formatDate(date: Date | null | undefined): string {
  return date && isValid(date) ? format(date, 'yyyy-MM-dd') : '';
}

function toCSV(
  headers: string[],
  rows: (string | number | boolean | undefined | null)[][]
): string {
  const escape = (val: string | number | boolean | undefined | null) => {
    if (val === undefined || val === null) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  return [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join(
    '\n'
  );
}

/**
 * @swagger
 * /api/export/csv:
 *   get:
 *     tags:
 *       - Export
 *     summary: Export data as CSV
 *     description: Export subscriptions or documents as a CSV file
 *     parameters:
 *       - in: query
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [subscriptions, documents]
 *         description: Type of data to export
 *     responses:
 *       200:
 *         description: CSV export file
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 *       400:
 *         description: Invalid export type
 *       401:
 *         description: Unauthorized
 */
export const GET = apiHandler(async (req: Request) => {
  const headersList = await headers();
  const userId = headersList.get('x-user-id');

  if (!userId) {
    throw new AuthError();
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');

  if (type !== 'subscriptions' && type !== 'documents') {
    throw new ValidationError('Invalid export type. Must be "subscriptions" or "documents".');
  }

  const em = await getEM();
  let csvContent = '';
  let filename = '';

  if (type === 'subscriptions') {
    const data = await em.find(SubscriptionEntity, { user: userId }, { populate: ['category'] });
    filename = `subscriptions-${new Date().toISOString().split('T')[0]}.csv`;

    csvContent = toCSV(
      [
        'Name',
        'Amount',
        'Currency',
        'Billing Cycle',
        'Start Date',
        'Next Billing Date',
        'Category',
        'URL',
        'Notes',
        'Active',
      ],
      data.map((item) => [
        item.name,
        item.amount,
        item.currency,
        item.billingCycle,
        formatDate(item.startDate),
        formatDate(item.nextBillingDate),
        item.category?.name || '',
        item.url,
        item.notes,
        item.isActive,
      ])
    );
  } else if (type === 'documents') {
    const data = await em.find(DocumentEntity, { user: userId });
    filename = `documents-${new Date().toISOString().split('T')[0]}.csv`;

    csvContent = toCSV(
      ['Name', 'Type', 'Number', 'Issue Date', 'Expiry Date', 'Issuing Authority', 'Notes'],
      data.map((item) => [
        item.name,
        item.type === 'custom' ? item.customType : item.type,
        item.documentNumber,
        formatDate(item.issueDate),
        formatDate(item.expiryDate),
        item.issuingAuthority,
        item.notes,
      ])
    );
  }

  // BOM for Excel compatibility
  const bom = '\uFEFF';

  return new NextResponse(bom + csvContent, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
});
