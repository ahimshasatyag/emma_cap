import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, CheckCircle, Clock, Copy, WarningOctagon, XCircle } from '@phosphor-icons/react';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { VerificationRecord } from '../types/verify.types';

function formatDate(iso?: string): string {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export interface VerificationResultCardProps {
  record: VerificationRecord;
  embedded?: boolean;
}

export function VerificationResultCard({
  record,
  embedded = false,
}: VerificationResultCardProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  if (!record.found || !record.status) {
    const notFoundContent = (
      <div className="p-6 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-elevation-2 text-on-surface-variant">
          <WarningOctagon size={24} weight="regular" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-on-surface">
            Token Verifikasi Tidak Ditemukan
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Token <span className="font-mono text-on-surface">{record.verifyToken || '(kosong)'}</span> belum tercatat pada registri dokumen EMMA CAP. Pastikan kode QR atau nomor dokumen yang Anda masukkan sesuai.
          </p>
        </div>
      </div>
    );

    if (embedded) {
      return notFoundContent;
    }

    return <Card padding="none">{notFoundContent}</Card>;
  }

  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/verify/${record.verifyToken}`
      : `/verify/${record.verifyToken}`;

  const handleCopyHash = async () => {
    if (!record.sha256) return;
    try {
      await navigator.clipboard.writeText(record.sha256);
      setCopiedHash(true);
      window.setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // Abaikan jika clipboard ditolak
    }
  };

  const bannerConfig =
    record.status === 'VALID'
      ? {
        container: 'bg-success-container text-on-success-container border-success/40',
        icon: <CheckCircle size={24} weight="fill" />,
        heading: 'Dokumen Sah dan Berlaku',
        sub: 'Tercatat resmi pada EMMA CAP dan tidak sedang dicabut.',
      }
      : record.status === 'REVOKED'
        ? {
          container: 'bg-danger-container text-on-danger-container border-danger',
          icon: <XCircle size={24} weight="fill" />,
          heading: 'Dokumen Telah Dicabut (Tidak Berlaku)',
          sub: record.revokeReason
            ? `Alasan pencabutan: ${record.revokeReason}`
            : 'Dokumen ini telah dicabut oleh pemilik otoritas.',
        }
        : {
          container: 'bg-warning-container text-on-warning-container border-warning/40',
          icon: <Clock size={24} weight="fill" />,
          heading: 'Menunggu Persetujuan',
          sub: 'Dokumen masih berada pada antrean persetujuan.',
        };

  const resultContent = (
    <div>
      <div className={`border-b px-6 py-5 flex flex-wrap items-start justify-between gap-4 ${bannerConfig.container}`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 shrink-0" aria-hidden="true">
            {bannerConfig.icon}
          </span>
          <div className="space-y-1">
            <h2 className="text-base font-semibold">{bannerConfig.heading}</h2>
            <p className="text-sm opacity-95">{bannerConfig.sub}</p>
            {record.status === 'REVOKED' && record.revokedAt && (
              <p className="text-xs font-mono pt-1">
                Dicabut pada {formatDate(record.revokedAt)} oleh {record.revokedBy ?? 'Owner'}
              </p>
            )}
          </div>
        </div>
        <StatusBadge status={record.status} />
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-start">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
          <div>
            <dt className="text-xs text-on-surface-variant">Nomor Dokumen</dt>
            <dd className="mt-0.5 font-mono font-medium text-on-surface">
              {record.documentNumber}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">Token Verifikasi</dt>
            <dd className="mt-0.5 font-mono text-on-surface break-all">{record.verifyToken}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-on-surface-variant">Judul Dokumen</dt>
            <dd className="mt-0.5 font-medium text-on-surface">{record.title}</dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">Diterbitkan Oleh</dt>
            <dd className="mt-0.5 text-on-surface">{record.issuedBy}</dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">Waktu Finalisasi</dt>
            <dd className="mt-0.5 text-on-surface tabular-nums">{formatDate(record.issuedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">Nama Berkas &amp; Halaman</dt>
            <dd className="mt-0.5 text-on-surface">
              {record.fileName} ({record.pageCount ?? 1} halaman)
            </dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">Cap yang Dibubuhkan</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {(record.stampNames ?? []).map((name) => (
                <Badge key={name} tone="neutral">
                  {name}
                </Badge>
              ))}
            </dd>
          </div>

          <div className="sm:col-span-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs text-on-surface-variant">Sidik Jari Hash SHA-256</dt>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleCopyHash()}
                leftIcon={copiedHash ? <Check size={14} weight="bold" /> : <Copy size={14} weight="regular" />}
              >
                {copiedHash ? 'Tersalin' : 'Salin Hash'}
              </Button>
            </div>
            <dd className="mt-1 rounded-lg border border-border bg-elevation-1 px-3 py-2 font-mono text-xs text-on-surface break-all select-all">
              {record.sha256}
            </dd>
          </div>
        </dl>

        <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-white p-4 text-center self-center md:self-start">
          <QRCodeSVG value={verifyUrl} size={132} level="M" includeMargin={false} />
          <p className="text-[11px] font-mono text-[#3d1c20]">QR Verifikasi</p>
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return resultContent;
  }

  return (
    <Card padding="none" className="overflow-hidden">
      {resultContent}
    </Card>
  );
}
