/**
 * MCP Document Tools
 * Tools for managing documents via Model Context Protocol
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getEM } from '@/lib/db';
import { DocumentEntity } from '@/entities/Document.entity';
import { DocumentTypeEntity } from '@/entities/DocumentType.entity';
import { ReminderEntity, ReminderPriority, NotifyVia } from '@/entities/Reminder.entity';
import {
  DocumentReminderRepeats,
  getDocumentLeadTimeDays,
  type DocumentReminderRepeat,
  type DocumentType,
} from '@/config';
import { logger } from '@/lib/logger';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import { subDays } from 'date-fns';
import {
  createStructuredToolResult,
  createToolAnnotations,
  requireMcpScope,
  withToolErrors,
} from './common';

const DEFAULT_DOCUMENT_REMINDER_LEAD_TIME = '3m' as const;
const DEFAULT_DOCUMENT_REMINDER_REPEAT: DocumentReminderRepeat = DocumentReminderRepeats.WEEKLY;

export function registerDocumentTools(server: McpServer): void {
  /**
   * list_document_types - List system and user-defined document types
   */
  server.registerTool(
    'list_document_types',
    {
      title: 'List Document Types',
      description:
        "List the system document types plus the authenticated user's own custom types, sorted by name. Returns { documentTypes }, each with id, name, and isSystem.",
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {},
      outputSchema: {
        documentTypes: z.array(z.any()),
      },
    },
    withToolErrors('list_document_types', async (_args, extra) => {
      const { userId } = requireMcpScope(extra, 'document-types:read');

      const em = await getEM();
      const documentTypes = await em.find(
        DocumentTypeEntity,
        { $or: [{ user: userId }, { isSystem: true }] } as FilterQuery<DocumentTypeEntity>,
        { orderBy: { name: 'ASC' } }
      );

      logger.info({ msg: 'MCP: list_document_types', userId, count: documentTypes.length });

      return createStructuredToolResult({ documentTypes });
    })
  );

  /**
   * list_documents - List user's documents
   */
  server.registerTool(
    'list_documents',
    {
      title: 'List Documents',
      description: 'List all documents for the authenticated user with optional filters',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        search: z.string().optional().describe('Search by name'),
        type: z
          .enum([
            'passport',
            'visa',
            'driver_license',
            'insurance',
            'certificate',
            'custom',
          ] as const)
          .optional()
          .describe('Filter by document type'),
        activeOnly: z.boolean().optional().default(true).describe('Only show active documents'),
        expiringSoon: z
          .boolean()
          .optional()
          .describe('Only show documents expiring within 30 days'),
        sortBy: z.string().optional().default('expiryDate').describe('Sort field'),
        sortOrder: z.enum(['asc', 'desc']).optional().default('asc').describe('Sort order'),
        limit: z
          .number()
          .min(1)
          .max(100)
          .optional()
          .default(50)
          .describe('Maximum number of results'),
      },
      outputSchema: {
        documents: z.array(z.any()),
        total: z.number(),
      },
    },
    withToolErrors(
      'list_documents',
      async (
        {
          search,
          type,
          activeOnly = true,
          expiringSoon,
          sortBy = 'expiryDate',
          sortOrder = 'asc',
          limit = 50,
        },
        extra
      ) => {
        const { userId } = requireMcpScope(extra, 'documents:read');

        const em = await getEM();
        const filter: FilterQuery<DocumentEntity> = { user: userId };

        if (search) {
          filter.name = { $like: `%${search}%` };
        }
        if (type) {
          filter.type = type as DocumentType;
        }
        if (activeOnly) {
          filter.isActive = true;
        }
        if (expiringSoon) {
          const thirtyDaysFromNow = new Date();
          thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
          filter.expiryDate = { $lte: thirtyDaysFromNow };
        }

        const documents = await em.find(DocumentEntity, filter, {
          orderBy: { [sortBy]: sortOrder === 'asc' ? QueryOrder.ASC : QueryOrder.DESC },
          limit,
        });

        const total = await em.count(DocumentEntity, filter);

        logger.info({ msg: 'MCP: list_documents', userId, count: documents.length });

        return createStructuredToolResult({ documents, total });
      }
    )
  );

  /**
   * get_document - Get a specific document
   */
  server.registerTool(
    'get_document',
    {
      title: 'Get Document',
      description: 'Get details of a specific document by ID',
      annotations: createToolAnnotations({ readOnly: true }),
      inputSchema: {
        id: z.string().uuid().describe('Document ID'),
      },
      outputSchema: {
        document: z.any(),
      },
    },
    withToolErrors('get_document', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'documents:read');

      const em = await getEM();
      const document = await em.findOne(DocumentEntity, { id, user: userId });

      if (!document) {
        throw new NotFoundError('Document not found');
      }

      logger.info({ msg: 'MCP: get_document', userId, documentId: id });

      return createStructuredToolResult({ document });
    })
  );

  /**
   * create_document - Create a new document
   */
  server.registerTool(
    'create_document',
    {
      title: 'Create Document',
      description:
        'Create a new document with expiry tracking. Always set reminderLeadTime and reminderRepeat when creating a document; if the user did not specify them, use the defaults described in those fields.',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: false,
      }),
      inputSchema: {
        name: z.string().min(1).describe('Document name'),
        type: z
          .enum([
            'passport',
            'visa',
            'driver_license',
            'insurance',
            'certificate',
            'custom',
          ] as const)
          .describe('Document type'),
        customType: z.string().optional().describe('Custom type name (required if type=custom)'),
        documentNumber: z.string().optional().describe('Document number/identifier'),
        issueDate: z.string().datetime().optional().describe('Issue date (ISO 8601)'),
        expiryDate: z.string().datetime().describe('Expiry date (ISO 8601)'),
        issuingAuthority: z.string().optional().describe('Issuing authority'),
        url: z.string().url().optional().describe('Document URL'),
        notes: z.string().optional().describe('Additional notes'),
        reminderLeadTime: z
          .enum(['1w', '2w', '3w', '1m', '2m', '3m', '4m', '5m', '6m'] as const)
          .default(DEFAULT_DOCUMENT_REMINDER_LEAD_TIME)
          .describe(
            'When to remind before expiry. Use 1w, 2w, 3w, 1m, 2m, 3m, 4m, 5m, or 6m. Default is 3m when the user does not specify a lead time.'
          ),
        reminderRepeat: z
          .enum(['none', 'daily', 'weekly', 'monthly'] as const)
          .default(DEFAULT_DOCUMENT_REMINDER_REPEAT)
          .describe(
            'How often to repeat document expiry notifications after the lead-time window opens. Use weekly by default unless the user asks for none, daily, or monthly.'
          ),
      },
      outputSchema: {
        document: z.any(),
      },
    },
    withToolErrors(
      'create_document',
      async (
        {
          name,
          type,
          customType,
          documentNumber,
          issueDate,
          expiryDate,
          issuingAuthority,
          url,
          notes,
          reminderLeadTime,
          reminderRepeat,
        },
        extra
      ) => {
        const { userId } = requireMcpScope(extra, 'documents:create');
        const effectiveReminderLeadTime = reminderLeadTime ?? DEFAULT_DOCUMENT_REMINDER_LEAD_TIME;
        const effectiveReminderRepeat = reminderRepeat ?? DEFAULT_DOCUMENT_REMINDER_REPEAT;

        if (type === 'custom' && !customType) {
          throw new ValidationError('customType is required when type is "custom"');
        }

        const em = await getEM();

        const document = em.create(DocumentEntity, {
          user: userId,
          name,
          type,
          customType,
          documentNumber,
          issueDate: issueDate ? new Date(issueDate) : undefined,
          expiryDate: new Date(expiryDate),
          issuingAuthority,
          url,
          notes,
          reminderLeadTime: effectiveReminderLeadTime,
          reminderRepeat: effectiveReminderRepeat,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as unknown as DocumentEntity);

        await em.persist(document).flush();

        // Create reminder if reminderLeadTime is set
        if (effectiveReminderLeadTime) {
          const expiryDateObj = new Date(expiryDate);
          const daysBefore = getDocumentLeadTimeDays(effectiveReminderLeadTime);
          const dueDate = subDays(expiryDateObj, daysBefore);

          // Only create reminder if due date is in the future
          if (dueDate > new Date()) {
            const reminder = em.create(ReminderEntity, {
              user: userId,
              title: `${document.name} - expiry reminder`,
              dueDate,
              priority:
                daysBefore <= 7
                  ? ReminderPriority.HIGH
                  : daysBefore <= 30
                    ? ReminderPriority.MEDIUM
                    : ReminderPriority.LOW,
              entityType: 'document',
              entityId: document.id,
              notifyVia: NotifyVia.APP,
              isActive: true,
              reminderLeadTime: daysBefore,
              reminderRepeat: effectiveReminderRepeat,
              createdAt: new Date(),
              updatedAt: new Date(),
            } as unknown as ReminderEntity);

            em.persist(reminder);
            await em.flush();
          }
        }

        logger.info({ msg: 'MCP: create_document', userId, documentId: document.id });

        return createStructuredToolResult({ document });
      }
    )
  );

  /**
   * update_document - Update an existing document
   */
  server.registerTool(
    'update_document',
    {
      title: 'Update Document',
      description: 'Update an existing document',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: false,
        idempotent: true,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Document ID'),
        name: z.string().min(1).optional().describe('New name'),
        expiryDate: z.string().datetime().optional().describe('New expiry date (ISO 8601)'),
        documentNumber: z.string().optional().describe('New document number'),
        issuingAuthority: z.string().optional().describe('New issuing authority'),
        url: z.string().url().optional().describe('New document URL'),
        notes: z.string().optional().describe('New notes'),
        isActive: z.boolean().optional().describe('Active status'),
      },
      outputSchema: {
        document: z.any(),
      },
    },
    withToolErrors(
      'update_document',
      async (
        { id, name, expiryDate, documentNumber, issuingAuthority, url, notes, isActive },
        extra
      ) => {
        const { userId } = requireMcpScope(extra, 'documents:update');

        const em = await getEM();
        const document = await em.findOne(DocumentEntity, { id, user: userId });

        if (!document) {
          throw new NotFoundError('Document not found');
        }

        // Update fields that are provided
        if (name !== undefined) document.name = name;
        if (expiryDate !== undefined) document.expiryDate = new Date(expiryDate);
        if (documentNumber !== undefined) document.documentNumber = documentNumber;
        if (issuingAuthority !== undefined) document.issuingAuthority = issuingAuthority;
        if (url !== undefined) document.url = url;
        if (notes !== undefined) document.notes = notes;
        if (isActive !== undefined) document.isActive = isActive;

        document.updatedAt = new Date();
        await em.flush();

        logger.info({ msg: 'MCP: update_document', userId, documentId: id });

        return createStructuredToolResult({ document });
      }
    )
  );

  /**
   * delete_document - Delete a document permanently
   */
  server.registerTool(
    'delete_document',
    {
      title: 'Delete Document',
      description: 'Delete a document permanently',
      annotations: createToolAnnotations({
        readOnly: false,
        destructive: true,
        idempotent: true,
      }),
      inputSchema: {
        id: z.string().uuid().describe('Document ID'),
      },
      outputSchema: {
        success: z.boolean(),
        message: z.string(),
      },
    },
    withToolErrors('delete_document', async ({ id }, extra) => {
      const { userId } = requireMcpScope(extra, 'documents:delete');

      const em = await getEM();
      const document = await em.findOne(DocumentEntity, { id, user: userId });

      if (!document) {
        throw new NotFoundError('Document not found');
      }

      await em.remove(document).flush();

      logger.info({ msg: 'MCP: delete_document', userId, documentId: id });

      return createStructuredToolResult({
        success: true,
        message: 'Document deleted successfully',
      });
    })
  );
}
