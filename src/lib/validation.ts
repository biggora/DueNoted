import { z } from 'zod';
import { DEFAULT_CURRENCY, ITEMS_PER_PAGE } from '@/lib/constants';

import {
  BillingCycles,
  DocumentTypes,
  ReminderPriorities,
  UserRoles,
  SUPPORTED_LOCALES,
  UserThemes,
  DocumentReminderLeadTimes,
  DocumentReminderRepeats,
  SubscriptionReminderRepeats,
  ReminderRepeats,
  WebhookFormats,
} from '@/config';

const NOTIFICATION_WEBHOOK_EVENTS = ['reminder', 'subscription', 'document'] as const;

export const idSchema = z.string().uuid();
export const emailSchema = z.string().email();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(ITEMS_PER_PAGE),
  search: z.string().optional(),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
  remember: z.boolean().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export function validateBody<T>(schema: z.ZodSchema<T>, body: unknown): T {
  return schema.parse(body);
}

export function validateQuery<T>(schema: z.ZodSchema<T>, searchParams: URLSearchParams): T {
  // Convert URLSearchParams to object
  const params: Record<string, unknown> = {};
  for (const [key, value] of searchParams.entries()) {
    params[key] = value;
  }
  return schema.parse(params);
}

export const createCategorySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  color: z.string().regex(/^#([0-9A-F]{3}){1,2}$/i, 'Invalid color hex code'),
  icon: z.string().nullable().optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  color: z
    .string()
    .regex(/^#([0-9A-F]{3}){1,2}$/i, 'Invalid color hex code')
    .optional(),
  icon: z.union([z.string().nullable(), z.literal('')]).optional(),
});

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const dateSchema = z.preprocess((arg) => {
  if (typeof arg === 'string') {
    // Parse date-only strings at noon UTC so the calendar date is preserved
    // regardless of server/client timezone offset.
    if (DATE_ONLY_PATTERN.test(arg)) return new Date(`${arg}T12:00:00Z`);
    return new Date(arg);
  }
  if (arg instanceof Date) return new Date(arg);
  return arg;
}, z.date());

const subscriptionAmountSchema = z.preprocess(
  (arg) => {
    if (arg === '' || arg === undefined) return undefined;
    if (arg === null) return null;

    if (typeof arg === 'string' || typeof arg === 'number') {
      return Number(arg);
    }

    return arg;
  },
  z.union([z.number().positive('Amount must be positive'), z.null()]).optional()
);

const subscriptionBaseSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  amount: subscriptionAmountSchema,
  amountUnknown: z.boolean().optional(),
  currency: z.string().min(1, 'Currency is required').default(DEFAULT_CURRENCY),
  billingCycle: z.enum([
    BillingCycles.DAILY,
    BillingCycles.WEEKLY,
    BillingCycles.MONTHLY,
    BillingCycles.QUARTERLY,
    BillingCycles.SEMIANNUAL,
    BillingCycles.YEARLY,
  ]),
  startDate: dateSchema.optional(),
  nextBillingDate: dateSchema.optional(),
  billingDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Billing date must be YYYY-MM-DD')
    .optional(),
  isActive: z.boolean().default(true),
  url: z.union([z.string().url('Invalid URL'), z.literal('')]).optional(),
  notes: z.string().optional(),
  source: z.string().optional(),
  evidenceUrl: z.union([z.string().url('Invalid URL'), z.literal('')]).optional(),
  messageIds: z.array(z.string().min(1, 'Message ID is required')).optional(),
  dryRun: z.boolean().optional(),
  upsert: z.boolean().optional(),
  reminderLeadTime: z.coerce.number().int().min(1).max(10).optional().nullable(),
  reminderRepeat: z
    .enum([
      SubscriptionReminderRepeats.NONE,
      SubscriptionReminderRepeats.ONCE_DAILY,
      SubscriptionReminderRepeats.TWICE_DAILY,
    ])
    .optional()
    .nullable(),
});

export const createSubscriptionSchema = subscriptionBaseSchema.superRefine((data, ctx) => {
  const hasKnownAmount = typeof data.amount === 'number';
  const hasUnknownAmount = data.amount === null || data.amountUnknown === true;

  if (hasKnownAmount && data.amountUnknown === true) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Amount cannot be marked unknown when a numeric amount is provided',
      path: ['amountUnknown'],
    });
  }

  if (!hasKnownAmount && !hasUnknownAmount) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Provide a positive amount or mark the amount as unknown',
      path: ['amount'],
    });
  }

  if (!data.startDate && !data.nextBillingDate && !data.billingDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Provide startDate, nextBillingDate, or billingDate',
      path: ['startDate'],
    });
  }
});

export const updateSubscriptionSchema = subscriptionBaseSchema
  .partial()
  .superRefine((data, ctx) => {
    const hasKnownAmount = typeof data.amount === 'number';
    const hasUnknownAmount = data.amount === null || data.amountUnknown === true;
    const touchesAmount =
      Object.prototype.hasOwnProperty.call(data, 'amount') ||
      Object.prototype.hasOwnProperty.call(data, 'amountUnknown');

    if (hasKnownAmount && data.amountUnknown === true) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Amount cannot be marked unknown when a numeric amount is provided',
        path: ['amountUnknown'],
      });
    }

    if (touchesAmount && !hasKnownAmount && !hasUnknownAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide a positive amount or mark the amount as unknown',
        path: ['amount'],
      });
    }
  });

export const createDocumentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.enum(Object.values(DocumentTypes) as [string, ...string[]]),
  customType: z.string().optional(),
  documentNumber: z.string().optional(),
  issueDate: z
    .preprocess((arg) => {
      if (typeof arg === 'string' || arg instanceof Date) return new Date(arg);
      return arg;
    }, z.date())
    .optional(),
  expiryDate: z.preprocess((arg) => {
    if (typeof arg === 'string' || arg instanceof Date) return new Date(arg);
    return arg;
  }, z.date()),
  issuingAuthority: z.string().optional(),
  url: z.string().url('Invalid URL').optional().or(z.literal('')),
  notes: z.string().optional(),
  isActive: z.boolean().default(true),
  reminderLeadTime: z
    .enum([
      DocumentReminderLeadTimes.ONE_WEEK,
      DocumentReminderLeadTimes.TWO_WEEKS,
      DocumentReminderLeadTimes.THREE_WEEKS,
      DocumentReminderLeadTimes.ONE_MONTH,
      DocumentReminderLeadTimes.TWO_MONTHS,
      DocumentReminderLeadTimes.THREE_MONTHS,
      DocumentReminderLeadTimes.FOUR_MONTHS,
      DocumentReminderLeadTimes.FIVE_MONTHS,
      DocumentReminderLeadTimes.SIX_MONTHS,
    ])
    .optional()
    .nullable(),
  reminderRepeat: z
    .enum([
      DocumentReminderRepeats.NONE,
      DocumentReminderRepeats.DAILY,
      DocumentReminderRepeats.WEEKLY,
      DocumentReminderRepeats.MONTHLY,
    ])
    .optional()
    .nullable(),
});

export const updateDocumentSchema = createDocumentSchema.partial();

export const createReminderSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  dueDate: z.preprocess((arg) => {
    if (typeof arg === 'string' || arg instanceof Date) return new Date(arg);
    return arg;
  }, z.date()),
  priority: z
    .enum([ReminderPriorities.LOW, ReminderPriorities.MEDIUM, ReminderPriorities.HIGH])
    .default(ReminderPriorities.MEDIUM),
  isCompleted: z.boolean().default(false),
  entityType: z.enum(['subscription', 'document', 'manual']).optional().default('manual'),
  entityId: z.string().uuid().optional(),
  isActive: z.boolean().default(true),
  reminderLeadTime: z.coerce.number().int().min(0).optional(),
  reminderRepeat: z
    .enum([
      ReminderRepeats.NONE,
      ReminderRepeats.ONCE_DAILY,
      ReminderRepeats.TWICE_DAILY,
      ReminderRepeats.DAILY,
      ReminderRepeats.WEEKLY,
      ReminderRepeats.MONTHLY,
    ])
    .optional()
    .nullable(),
});

export const updateReminderSchema = createReminderSchema.partial();

// Notification schemas
export const notificationFilterSchema = z.object({
  type: z.enum(['info', 'warning', 'danger']).optional(),
  isRead: z
    .preprocess((val) => {
      if (val === 'true') return true;
      if (val === 'false') return false;
      return val;
    }, z.boolean().optional())
    .optional(),
});

// User schemas
export const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum([UserRoles.USER, UserRoles.ADMIN]).default(UserRoles.USER),
  locale: z.enum(SUPPORTED_LOCALES as unknown as [string, ...string[]]).default('ru'),
  theme: z.enum([UserThemes.LIGHT, UserThemes.DARK, UserThemes.SYSTEM]).default(UserThemes.SYSTEM),
  currency: z.string().min(1, 'Currency is required').default(DEFAULT_CURRENCY),
});

export const updateUserSchema = createUserSchema.partial().extend({
  password: z.string().min(8, 'Password must be at least 8 characters').optional(),
});

const notificationWebhookSchema = z
  .object({
    enabled: z.boolean(),
    url: z.string().optional(),
    secret: z.string().optional(),
    events: z.array(z.enum(NOTIFICATION_WEBHOOK_EVENTS)),
  })
  .superRefine((data, ctx) => {
    const url = data.url?.trim() ?? '';

    if (url) {
      const result = z.url().safeParse(url);
      if (!result.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Invalid URL',
          path: ['url'],
        });
      }
    }

    if (data.enabled && !url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Webhook URL is required when webhook notifications are enabled',
        path: ['url'],
      });
    }
  });

const webhookTargetSchema = z
  .object({
    id: z.string().min(1).max(100).optional(),
    name: z.string().trim().min(1, 'Name is required').max(60),
    enabled: z.boolean(),
    url: z.string().trim().max(2048),
    // undefined or '' keeps the stored secret, null clears it
    secret: z.string().nullable().optional(),
    format: z.enum(WebhookFormats),
    events: z.array(z.enum(NOTIFICATION_WEBHOOK_EVENTS)),
  })
  .superRefine((data, ctx) => {
    if (data.url) {
      const isHttpUrl = z.url({ protocol: /^https?$/ }).safeParse(data.url).success;
      if (!isHttpUrl) {
        ctx.addIssue({ code: 'custom', message: 'Invalid URL', path: ['url'] });
      }
    } else if (data.enabled) {
      ctx.addIssue({
        code: 'custom',
        message: 'Webhook URL is required when the webhook is enabled',
        path: ['url'],
      });
    }
  });

export const updateMeSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  locale: z.enum(SUPPORTED_LOCALES as unknown as [string, ...string[]]).optional(),
  theme: z.enum([UserThemes.LIGHT, UserThemes.DARK, UserThemes.SYSTEM]).optional(),
  currency: z.string().min(1, 'Currency is required').optional(),
  defaultReminderDays: z.array(z.number().int().min(0)).optional(),
  defaultSubscriptionReminder: z
    .object({
      leadTime: z.coerce.number().int().min(1).max(10),
      repeat: z.enum([
        SubscriptionReminderRepeats.NONE,
        SubscriptionReminderRepeats.ONCE_DAILY,
        SubscriptionReminderRepeats.TWICE_DAILY,
      ]),
    })
    .optional(),
  defaultDocumentReminder: z
    .object({
      leadTime: z.enum([
        DocumentReminderLeadTimes.ONE_WEEK,
        DocumentReminderLeadTimes.TWO_WEEKS,
        DocumentReminderLeadTimes.THREE_WEEKS,
        DocumentReminderLeadTimes.ONE_MONTH,
        DocumentReminderLeadTimes.TWO_MONTHS,
        DocumentReminderLeadTimes.THREE_MONTHS,
        DocumentReminderLeadTimes.FOUR_MONTHS,
        DocumentReminderLeadTimes.FIVE_MONTHS,
        DocumentReminderLeadTimes.SIX_MONTHS,
      ]),
      repeat: z.enum([
        DocumentReminderRepeats.NONE,
        DocumentReminderRepeats.DAILY,
        DocumentReminderRepeats.WEEKLY,
        DocumentReminderRepeats.MONTHLY,
      ]),
    })
    .optional(),
  notificationWebhook: notificationWebhookSchema.optional(),
  notificationWebhooks: z.array(webhookTargetSchema).max(10).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const reorderCategoriesSchema = z.object({
  orders: z.array(
    z.object({
      id: z.string().uuid(),
      sortOrder: z.number().int(),
    })
  ),
});

export const markNotificationReadSchema = z.object({
  isRead: z.boolean().default(true),
});

export const updateSystemSettingSchema = z.object({
  value: z.string().optional(),
  description: z.string().optional(),
});

// Helper to convert string role to UserRole enum
export function mapRoleToEnum(role: 'user' | 'admin'): 'user' | 'admin' {
  return role;
}

// Admin settings schemas
export const smtpConfigSchema = z.object({
  enabled: z.boolean(),
  host: z.string().optional(),
  port: z.number().int().min(1).max(65535).optional(),
  user: z.string().optional(),
  pass: z.string().optional(),
  from: z.string().optional(),
  secure: z.boolean(),
});

export const webhookConfigSchema = z.object({
  enabled: z.boolean(),
  url: z.string().optional(),
  secret: z.string().optional(),
  events: z.array(z.enum(NOTIFICATION_WEBHOOK_EVENTS)),
  format: z.enum(WebhookFormats).optional(),
});

export const appriseConfigSchema = z.object({
  enabled: z.boolean(),
  url: z.string().optional(),
  urls: z.string().optional(),
});

export const adminSettingsSchema = z.object({
  smtp: smtpConfigSchema.optional(),
  webhook: webhookConfigSchema.optional(),
  apprise: appriseConfigSchema.optional(),
});

export type SmtpConfigInput = z.infer<typeof smtpConfigSchema>;
export type WebhookConfigInput = z.infer<typeof webhookConfigSchema>;
export type AppriseConfigInput = z.infer<typeof appriseConfigSchema>;
export type AdminSettingsInput = z.infer<typeof adminSettingsSchema>;
