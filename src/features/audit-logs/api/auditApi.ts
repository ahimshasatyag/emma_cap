import { apiRequest, hasRemoteApi } from '@/lib/apiClient';
import { readLocalDb } from '@/lib/localStore';
import type { AuditLogEntry } from '../types/audit.types';

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  if (hasRemoteApi()) {
    return apiRequest<AuditLogEntry[]>('/audit-logs');
  }
  return readLocalDb().auditLogs;
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
}

export function exportAuditLogsToCsv(entries: AuditLogEntry[]): void {
  const headers = [
    'ID',
    'Timestamp',
    'Akun',
    'Peran',
    'Aksi',
    'Tipe Target',
    'ID Target',
    'Ringkasan',
    'Metadata',
  ];

  const rows = entries.map((entry) => [
    entry.id,
    entry.timestamp,
    entry.actorName,
    entry.actorRole,
    entry.action,
    entry.targetType,
    entry.targetId,
    entry.summary,
    entry.metadata ?? '',
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `emma-cap-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
