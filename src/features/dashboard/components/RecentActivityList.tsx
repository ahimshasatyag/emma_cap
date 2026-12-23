import { Link } from 'react-router-dom';
import { ClockCounterClockwise } from '@phosphor-icons/react';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Table, type TableColumn } from '@/components/ui/Table';
import { ActionBadge } from '@/features/audit-logs/components/ActionBadge';
import type { AuditLogEntry } from '@/features/audit-logs/types/audit.types';

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export interface RecentActivityListProps {
  entries: AuditLogEntry[];
}

export function RecentActivityList({ entries }: RecentActivityListProps) {
  const columns: TableColumn<AuditLogEntry>[] = [
    {
      key: 'action',
      header: 'Aksi',
      render: (entry) => <ActionBadge action={entry.action} compact />,
    },
    {
      key: 'activity',
      header: 'Aktivitas & Target',
      render: (entry) => (
        <div className="min-w-[200px] space-y-0.5">
          <p className="text-xs font-medium text-on-surface leading-snug">{entry.summary}</p>
          <p className="font-mono text-[11px] text-on-surface-variant">
            {entry.targetId}
            <span className="mx-1.5 opacity-50">|</span>
            <span>{entry.targetType}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'account',
      header: 'Akun',
      render: (entry) => (
        <div className="whitespace-nowrap space-y-0.5">
          <p className="text-xs font-medium text-on-surface">{entry.actorName}</p>
          <p className="font-mono text-[11px] text-on-surface-variant">{entry.actorRole}</p>
        </div>
      ),
    },
    {
      key: 'timestamp',
      header: 'Waktu',
      align: 'right',
      render: (entry) => (
        <time
          dateTime={entry.timestamp}
          className="font-mono text-xs text-on-surface-variant whitespace-nowrap tabular-nums"
        >
          {formatDateTime(entry.timestamp)}
        </time>
      ),
    },
  ];

  return (
    <Card padding="none" className="overflow-hidden">
      <CardHeader
        title="Aktivitas Tercatat Terbaru"
        action={
          <Link
            to="/audit-logs"
            className="text-xs font-medium text-primary hover:text-secondary underline underline-offset-4"
          >
            Buka seluruh audit log
          </Link>
        }
      />

      {entries.length === 0 ? (
        <EmptyState
          embedded
          icon={<ClockCounterClockwise size={24} weight="regular" />}
          title="Belum ada aktivitas dokumen tercatat"
          description="Setiap pembubuhan cap, perubahan master cap, dan pembaruan izin staf akan muncul di sini secara otomatis."
        />
      ) : (
        <Table
          embedded
          columns={columns}
          rows={entries}
          getRowKey={(entry) => entry.id}
          caption="Tabel aktivitas tercatat terbaru"
        />
      )}
    </Card>
  );
}
