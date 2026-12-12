import { createSwaggerSpec } from 'next-swagger-doc';
import { generateSwaggerSchemas } from './swagger-schema-generator';
import { APP_NAME } from './constants';
import { BillingCycles } from '@/config';

export const getApiDocs = async () => {
  // Generate schemas automatically from entities
  const entitySchemas = generateSwaggerSchemas();
  const subscriptionSchema = {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid', description: 'Unique identifier' },
      createdAt: { type: 'string', format: 'date-time', description: 'Creation timestamp' },
      updatedAt: { type: 'string', format: 'date-time', description: 'Last update timestamp' },
      name: { type: 'string', description: 'Subscription name' },
      description: { type: 'string', nullable: true, description: 'Optional description' },
      amount: {
        type: 'number',
        nullable: true,
        description: 'Billing amount, or null when the amount is unknown',
      },
      amountUnknown: {
        type: 'boolean',
        description: 'Whether the subscription amount is currently unknown',
      },
      currency: { type: 'string', description: 'Currency code' },
      billingCycle: {
        type: 'string',
        enum: Object.values(BillingCycles),
        description: 'Recurring billing interval',
      },
      startDate: { type: 'string', format: 'date-time', description: 'Subscription start date' },
      nextBillingDate: {
        type: 'string',
        format: 'date-time',
        description: 'Next billing date',
      },
      isActive: { type: 'boolean', description: 'Whether the subscription is active' },
      isArchived: { type: 'boolean', description: 'Whether the subscription is archived' },
      archivedAt: {
        type: 'string',
        format: 'date-time',
        nullable: true,
        description: 'Archive timestamp',
      },
      url: { type: 'string', nullable: true, description: 'Management URL' },
      notes: { type: 'string', nullable: true, description: 'Notes and agent metadata' },
      reminderLeadTime: {
        type: 'integer',
        nullable: true,
        description: 'Reminder lead time in days',
      },
      reminderRepeat: {
        type: 'string',
        nullable: true,
        description: 'Reminder repeat strategy',
      },
      lastReminderSentAt: {
        type: 'string',
        format: 'date-time',
        nullable: true,
        description: 'Last reminder send timestamp',
      },
    },
  };

  return createSwaggerSpec({
    apiFolder: 'src/app/api',
    definition: {
      openapi: '3.0.0',
      info: {
        title: `${APP_NAME} API`,
        version: '1.0.0',
        description: `API documentation for ${APP_NAME} application`,
      },
      components: {
        securitySchemes: {
          BearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
          ApiKeyAuth: {
            type: 'apiKey',
            in: 'header',
            name: 'x-api-key',
            description:
              'API key sent in the x-api-key header (create one in Settings > API Keys); read-only keys allow reads, sync keys allow reads and creates, full-access keys allow everything.',
          },
        },
        schemas: {
          ...entitySchemas,
          Subscription: subscriptionSchema,
        },
      },
      security: [
        {
          BearerAuth: [],
        },
        {
          ApiKeyAuth: [],
        },
      ],
    },
  });
};
