import { useRef, useState } from 'react';
import {
  CheckCircle,
  FilePdf,
  Fingerprint,
  WarningOctagon,
  XCircle,
} from '@phosphor-icons/react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { computeSha256Hex } from '@/lib/sha256';
import { formatFileSize, validatePdfFile } from '@/lib/fileValidation';
import { fetchVerificationByHash } from '../api/verifyApi';
import type { VerificationRecord } from '../types/verify.types';

export interface LocalHashCheckerProps {
  expectedHash?: string;
  embedded?: boolean;
  onDocumentMatched?: (record: VerificationRecord | null) => void;
}

type HashCheckStatus = 'matched' | 'revoked' | 'mismatch' | 'not_registered';

interface HashCheckOutcome {
  fileName: string;
  fileSize: number;
  computedHash: string;
  status: HashCheckStatus;
  matchedRecord?: VerificationRecord;
}

export function LocalHashChecker({
  expectedHash,
  embedded = false,
  onDocumentMatched,
}: LocalHashCheckerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isComputing, setIsComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<HashCheckOutcome | null>(null);

  const processFile = async (file: File) => {
    setError(null);
    setOutcome(null);

    const validation = await validatePdfFile(file);
    if (!validation.valid) {
      setError(validation.error ?? 'Berkas PDF tidak valid.');
      onDocumentMatched?.(null);
      return;
    }

    setIsComputing(true);
    try {
      const computedHash = await computeSha256Hex(file);

      if (expectedHash) {
        const isMatch = computedHash.toLowerCase() === expectedHash.toLowerCase();
        setOutcome({
          fileName: file.name,
          fileSize: file.size,
          computedHash,
          status: isMatch ? 'matched' : 'mismatch',
        });
        return;
      }

      const registryRecord = await fetchVerificationByHash(computedHash);
      if (registryRecord.found) {
        onDocumentMatched?.(registryRecord);
        setOutcome({
          fileName: file.name,
          fileSize: file.size,
          computedHash,
          status: registryRecord.status === 'REVOKED' ? 'revoked' : 'matched',
          matchedRecord: registryRecord,
        });
      } else {
        onDocumentMatched?.(null);
        setOutcome({
          fileName: file.name,
          fileSize: file.size,
          computedHash,
          status: 'not_registered',
        });
      }
    } catch {
      setError('Gagal menghitung kode dokumen (SHA-256) pada browser ini.');
      onDocumentMatched?.(null);
    } finally {
      setIsComputing(false);
    }
  };

  const checkerBody = (
    <div className="p-6 space-y-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file) void processFile(file);
        }}
        className={cn(
          'rounded-xl border-2 border-dashed p-6 text-center space-y-3 transition-colors duration-150',
          isDragging
            ? 'border-primary bg-primary-container/25'
            : 'border-outline-variant bg-elevation-1',
        )}
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-surface border border-border text-on-surface-variant">
          <Fingerprint size={22} weight="regular" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-on-surface">
            Pilih atau jatuhkan salinan PDF untuk memeriksa keutuhan berkas
          </p>
          <p className="text-xs text-on-surface-variant">
            Jika satu piksel atau karakter PDF diubah setelah finalisasi, nilai kode dokumen akan berbeda.
          </p>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void processFile(file);
              event.target.value = '';
            }}
          />
          <Button
            variant="secondary"
            loading={isComputing}
            onClick={() => inputRef.current?.click()}
            leftIcon={<FilePdf size={16} weight="regular" />}
          >
            {outcome ? 'Pilih Berkas PDF Lain' : 'Pilih Berkas PDF'}
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger bg-danger-container px-4 py-3 text-xs font-medium text-on-danger-container"
        >
          {error}
        </div>
      )}

      {outcome && (
        <div className="space-y-3">
          {outcome.status === 'matched' && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-success/50 bg-success-container px-4 py-3.5 text-on-success-container"
            >
              <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  {outcome.matchedRecord?.documentNumber
                    ? `Dokumen Valid & Cocok (${outcome.matchedRecord.documentNumber})`
                    : 'Kode Dokumen Cocok Sempurna'}
                </p>
                <p className="text-xs">
                  Berkas <span className="font-medium">{outcome.fileName}</span> ({formatFileSize(outcome.fileSize)}) identik dengan dokumen asli yang difinalisasi.
                </p>
              </div>
            </div>
          )}

          {outcome.status === 'revoked' && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-danger bg-danger-container px-4 py-3.5 text-on-danger-container"
            >
              <WarningOctagon size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  Dokumen Cocok, Tetapi Berstatus DICABUT ({outcome.matchedRecord?.documentNumber})
                </p>
                <p className="text-xs">
                  Berkas <span className="font-medium">{outcome.fileName}</span> ({formatFileSize(outcome.fileSize)}) cocok dengan arsip resmi, namun dokumen ini sudah dicabut dan tidak berlaku lagi.
                </p>
              </div>
            </div>
          )}

          {outcome.status === 'mismatch' && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-danger bg-danger-container px-4 py-3.5 text-on-danger-container"
            >
              <XCircle size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">Kode Dokumen Tidak Cocok</p>
                <p className="text-xs">
                  Berkas <span className="font-medium">{outcome.fileName}</span> ({formatFileSize(outcome.fileSize)}) berbeda dari versi yang tercatat pada dokumen ini atau telah mengalami modifikasi.
                </p>
              </div>
            </div>
          )}

          {outcome.status === 'not_registered' && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-danger bg-danger-container px-4 py-3.5 text-on-danger-container"
            >
              <XCircle size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">Dokumen Tidak Terdaftar atau Telah Dimodifikasi</p>
                <p className="text-xs">
                  Berkas <span className="font-medium">{outcome.fileName}</span> ({formatFileSize(outcome.fileSize)}) tidak cocok dengan dokumen bercap mana pun pada registri saat ini.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-lg border border-border bg-elevation-1 p-3.5 space-y-1">
            <p className="text-xs font-medium text-on-surface-variant">
              Hasil perhitungan lokal ({outcome.fileName}):
            </p>
            <p className="font-mono text-xs text-on-surface break-all select-all">
              {outcome.computedHash}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return checkerBody;
  }

  return <Card padding="none">{checkerBody}</Card>;
}
