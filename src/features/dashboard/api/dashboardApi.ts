import { apiRequest, hasRemoteApi } from '@/lib/apiClient';
import { readLocalDb } from '@/lib/localStore';
import type { AuditLogEntry } from '@/features/audit-logs/types/audit.types';
import type { StampedDocumentRecord } from '@/features/documents/types/document.types';

export interface DashboardSummary {
  validDocumentsCount: number;
  revokedDocumentsCount: number;
  pendingDocumentsCount: number;
  activeStampsCount: number;
  totalStampsCount: number;
  activeUsersCount: number;
  recentActivities: AuditLogEntry[];
  revokedAlerts: StampedDocumentRecord[];
  documents: StampedDocumentRecord[];
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  if (hasRemoteApi()) {
    return apiRequest<DashboardSummary>('/dashboard/summary');
  }

  const db = readLocalDb();
  const validDocumentsCount = db.documents.filter((d) => d.status === 'VALID').length;
  const revokedDocumentsCount = db.documents.filter((d) => d.status === 'REVOKED').length;
  const pendingDocumentsCount = db.documents.filter((d) => d.status === 'PENDING').length;
  const activeStampsCount = db.stamps.filter((s) => s.active).length;
  const activeUsersCount = db.users.filter((u) => u.active).length;
  const revokedAlerts = db.documents.filter((d) => d.status === 'REVOKED').slice(0, 5);

  return {
    validDocumentsCount,
    revokedDocumentsCount,
    pendingDocumentsCount,
    activeStampsCount,
    totalStampsCount: db.stamps.length,
    activeUsersCount,
    recentActivities: db.auditLogs.slice(0, 8),
    revokedAlerts,
    documents: db.documents,
  };
}
