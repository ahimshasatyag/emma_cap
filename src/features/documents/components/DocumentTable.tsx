import { Link } from 'react-router-dom';
import { DownloadSimple, Prohibit, ShieldCheck } from '@phosphor-icons/react';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Table, type TableColumn } from '@/components/ui/Table';
import { formatShortHash } from '@/lib/sha256';
import type { UserRole } from '@/types/common.types';
import type { StampedDocumentRecord } from '../types/document.types';

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export interface DocumentTableProps {
  documents: StampedDocumentRecord[];
  userRole: UserRole;
  embedded?: boolean;
  onDownload: (doc: StampedDocumentRecord) => void;
  onRequestRevoke: (doc: StampedDocumentRecord) => void;
}

export function DocumentTable({
  documents,
  userRole,
  embedded = false,
  onDownload,
  onRequestRevoke,
}: DocumentTableProps) {
  const columns: TableColumn<StampedDocumentRecord>[] = [
    {
      key: 'document',
      header: 'Dokumen',
      render: (doc) => (
        <div className="min-w-[200px] space-y-0.5">
          <p className="font-mono text-xs font-medium text-on-surface-variant">
            {doc.documentNumber}
          </p>
          <p className="font-medium text-on-surface">{doc.title}</p>
          <p className="text-xs text-on-surface-variant">
            {doc.fileName} ({doc.pageCount} hal.)
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (doc) => (
        <div className="space-y-1">
          <StatusBadge status={doc.status} />
          {doc.status === 'REVOKED' && doc.revokeReason && (
            <p className="max-w-[180px] truncate text-[11px] text-danger" title={doc.revokeReason}>
              {doc.revokeReason}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'hash',
      header: 'Hash SHA-256',
      render: (doc) => (
        <div className="space-y-0.5">
          <p className="font-mono text-xs text-on-surface" title={doc.sha256}>
            {formatShortHash(doc.sha256)}
          </p>
          <p className="text-[11px] text-on-surface-variant">
            {doc.stampNames.join(', ')}
          </p>
        </div>
      ),
    },
    {
      key: 'issued',
      header: 'Penerbit & Waktu',
      render: (doc) => (
        <div className="whitespace-nowrap space-y-0.5">
          <p className="text-xs font-medium text-on-surface">{doc.createdByName}</p>
          <p className="text-xs font-mono text-on-surface-variant tabular-nums">
            {formatDate(doc.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Tindakan',
      align: 'right',
      render: (doc) => (
        <div className="flex items-center justify-end gap-1.5 flex-wrap">
          {doc.localPdfBase64 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onDownload(doc)}
              leftIcon={<DownloadSimple size={14} weight="bold" />}
            >
              Unduh
            </Button>
          )}
          <Link
            to={`/documents/verify/${doc.verifyToken}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-elevation-2 transition-colors"
          >
            <ShieldCheck size={14} weight="regular" aria-hidden="true" />
            <span>Verifikasi</span>
          </Link>
          {userRole === 'OWNER' && doc.status === 'VALID' && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => onRequestRevoke(doc)}
              leftIcon={<Prohibit size={14} weight="bold" />}
            >
              Cabut
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      rows={documents}
      getRowKey={(doc) => doc.id}
      caption="Daftar riwayat dokumen bercap"
      embedded={embedded}
    />
  );
}
