export const USER_ROLES = {
  OWNER: 'OWNER',
  OPERATOR: 'OPERATOR',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const DOCUMENT_STATUS = {
  VALID: 'VALID',
  PENDING: 'PENDING',
  REVOKED: 'REVOKED',
} as const;

export type DocumentStatus = (typeof DOCUMENT_STATUS)[keyof typeof DOCUMENT_STATUS];

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiErrorShape {
  status: number;
  code: string;
  message: string;
}

export type ToastTone = 'success' | 'warning' | 'danger' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}
