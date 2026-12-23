import { Table, type TableColumn } from '@/components/ui/Table';
import { ActionBadge } from './ActionBadge';
import type { AuditLogEntry } from '../types/audit.types';

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export interface AuditTableProps {
  entries: AuditLogEntry[];
  embedded?: boolean;
  pageSize?: number;
}

export function AuditTable({ entries, embedded = false, pageSize }: AuditTableProps) {
  const columns: TableColumn<AuditLogEntry>[] = [
    {
      key: 'timestamp',
      header: 'Waktu (WIB/Lokal)',
      render: (entry) => (
        <time
          dateTime={entry.timestamp}
          className="font-mono text-xs text-on-surface-variant whitespace-nowrap tabular-nums"
        >
          {formatTimestamp(entry.timestamp)}
        </time>
      ),
    },
    {
      key: 'action',
      header: 'Aksi',
      render: (entry) => <ActionBadge action={entry.action} compact />,
    },
    {
      key: 'account',
      header: 'Akun',
      render: (entry) => (
        <div className="whitespace-nowrap">
          <p className="text-xs font-medium text-on-surface">{entry.actorName}</p>
          <p className="text-[11px] font-mono text-on-surface-variant">{entry.actorRole}</p>
        </div>
      ),
    },
    {
      key: 'target',
      header: 'Target',
      render: (entry) => (
        <div className="whitespace-nowrap">
          <p className="font-mono text-xs text-on-surface">{entry.targetId}</p>
          <p className="text-[11px] text-on-surface-variant">{entry.targetType}</p>
        </div>
      ),
    },
    {
      key: 'summary',
      header: 'Rincian Aktivitas',
      render: (entry) => (
        <div className="min-w-[220px] space-y-0.5">
          <p className="text-xs text-on-surface">{entry.summary}</p>
          {entry.metadata && (
            <p className="font-mono text-[11px] text-on-surface-variant break-all">
              {entry.metadata}
            </p>
          )}
        </div>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      rows={entries}
      getRowKey={(entry) => entry.id}
      caption="Tabel log aktivitas append-only"
      embedded={embedded}
      pageSize={pageSize}
    />
  );
}
