export type AuditAction =
  | 'LOGIN'
  | 'LOGOUT'
  | 'DOCUMENT_FINALIZED'
  | 'DOCUMENT_REVOKED'
  | 'STAMP_CREATED'
  | 'STAMP_STATUS_CHANGED'
  | 'USER_CREATED'
  | 'USER_PERMISSION_UPDATED'
  | 'USER_STATUS_CHANGED';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: AuditAction;
  targetType: 'AUTH' | 'DOCUMENT' | 'STAMP' | 'USER';
  targetId: string;
  summary: string;
  metadata?: string;
}

export interface AuditFilterParams {
  search: string;
  action: AuditAction | 'ALL';
  dateFrom: string;
  dateTo: string;
}
