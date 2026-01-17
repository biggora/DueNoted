import { createSwaggerSpec } from 'next-swagger-doc';

export const getApiDocs = async () => {
  return createSwaggerSpec({
    apiFolder: 'src/app/api',
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'NoteMe API',
        version: '1.0.0',
        description: 'API documentation for NoteMe application',
      },
      components: {
        securitySchemes: {
          BearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
        schemas: {
          Pagination: {
            type: 'object',
            properties: {
              total: { type: 'integer' },
              page: { type: 'integer' },
              limit: { type: 'integer' },
              pages: { type: 'integer' },
            },
          },
          Category: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string' },
              color: { type: 'string' },
              icon: { type: 'string', nullable: true },
              isSystem: { type: 'boolean' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          User: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              email: { type: 'string', format: 'email' },
              name: { type: 'string' },
              role: { type: 'string', enum: ['user', 'admin'] },
              locale: { type: 'string' },
              theme: { type: 'string' },
              currency: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          Subscription: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string' },
              description: { type: 'string', nullable: true },
              amount: { type: 'number' },
              currency: { type: 'string' },
              billingCycle: {
                type: 'string',
                enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
              },
              startDate: { type: 'string', format: 'date-time' },
              nextBillingDate: { type: 'string', format: 'date-time' },
              isActive: { type: 'boolean' },
              isArchived: { type: 'boolean' },
              archivedAt: { type: 'string', format: 'date-time', nullable: true },
              url: { type: 'string', nullable: true },
              notes: { type: 'string', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          Reminder: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              title: { type: 'string' },
              description: { type: 'string', nullable: true },
              dueDate: { type: 'string', format: 'date-time' },
              priority: { type: 'string', enum: ['low', 'medium', 'high'] },
              isCompleted: { type: 'boolean' },
              entityType: { type: 'string', enum: ['subscription', 'document', 'manual'] },
              entityId: { type: 'string', nullable: true },
              notifyVia: { type: 'string', enum: ['app', 'email', 'webhook'] },
              isEnabled: { type: 'boolean' },
              daysBefore: { type: 'integer', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          Document: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string' },
              type: {
                type: 'string',
                enum: ['passport', 'visa', 'driver_license', 'insurance', 'certificate', 'custom'],
              },
              customType: { type: 'string', nullable: true },
              documentNumber: { type: 'string', nullable: true },
              issueDate: { type: 'string', format: 'date-time', nullable: true },
              expiryDate: { type: 'string', format: 'date-time' },
              issuingAuthority: { type: 'string', nullable: true },
              notes: { type: 'string', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          DocumentType: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string' },
              isSystem: { type: 'boolean' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          Notification: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              title: { type: 'string' },
              message: { type: 'string' },
              type: { type: 'string', enum: ['info', 'warning', 'danger'] },
              isRead: { type: 'boolean' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          Setting: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              key: { type: 'string' },
              value: { type: 'string' },
              description: { type: 'string', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
      security: [
        {
          BearerAuth: [],
        },
      ],
    },
  });
};
