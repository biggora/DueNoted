export type UrgencyLevel = 'expired' | 'urgent' | 'warning' | 'normal';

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
}
