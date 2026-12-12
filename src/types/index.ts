export type UrgencyLevel = 'expired' | 'urgent' | 'warning' | 'normal';

import { BillingCycle, DocumentType as DocumentTypeEnum, type WebhookFormat } from '@/config';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  locale: string;
  theme: string;
  currency: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  defaultSubscriptionReminder?: {
    leadTime: number;
    repeat: string;
  };
  defaultDocumentReminder?: {
    leadTime: string;
    repeat: string;
  };
  defaultReminderDays?: number[];
  notificationWebhook?: NotificationWebhookPublic;
  notificationWebhooks?: WebhookTargetPublic[];
}

export type NotificationWebhookEvent = 'reminder' | 'subscription' | 'document';

export interface WebhookTargetPublic {
  id: string;
  name: string;
  enabled: boolean;
  url: string;
  hasSecret: boolean;
  format: WebhookFormat;
  events: NotificationWebhookEvent[];
}

export interface NotificationWebhookPublic {
  enabled: boolean;
  url: string;
  hasSecret: boolean;
  events: NotificationWebhookEvent[];
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string;
  isSystem: boolean;
  sortOrder: number;
  subscriptionCount?: number;
  documentCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  name: string;
  description?: string;
  amount: number;
  currency: string;
  billingCycle: BillingCycle;
  startDate: string;
  nextBillingDate: string;
  isActive: boolean;
  isArchived: boolean;
  archivedAt?: string;
  url?: string;
  notes?: string;
  categoryId?: string | null;
  reminderLeadTime?: number | null;
  reminderRepeat?: string | null;
  category?: Partial<Category>;
}

export interface SubscriptionStats {
  monthlyTotal: number;
  yearlyTotal: number;
  activeCount: number;
  inactiveCount: number;
}

export interface Document {
  id: string;
  name: string;
  type: DocumentTypeEnum;
  customType?: string;
  documentNumber?: string;
  issueDate?: string;
  expiryDate: string;
  issuingAuthority?: string;
  url?: string;
  notes?: string;
  isActive: boolean;
  reminderLeadTime?: string | null;
  reminderRepeat?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentType {
  id: string;
  name: string;
  isSystem: boolean;
}

export interface DocumentStats {
  documentCount: number;
  expiringDocumentCount: number;
  expiredDocumentCount: number;
  validDocumentCount: number;
}

export type ReminderPriority = 'low' | 'medium' | 'high';

export interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  priority: ReminderPriority;
  isCompleted: boolean;
  entityType?: 'subscription' | 'document' | 'manual';
  entityId?: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType = 'info' | 'warning' | 'danger';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}
